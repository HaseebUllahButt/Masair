import {entry} from './kit.js'
import {buildPier,buildMetro,buildStation} from './metro.js'
import {transport,bus} from './vehicle.js'
export const MODELS={
 pier:entry(4.88,7.6,2,buildPier),
 viaduct:entry(9.44,10,56,()=>buildMetro({track:Array.from({length:15},(_,i)=>[i*i*.024,9,4*i-28])})),
 station:entry(22.6,16.5,62,()=>buildStation()),
 metrobus:transport(2.55,3.43,18,low=>bus(low))
}
