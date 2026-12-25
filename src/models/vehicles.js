// All vehicles. The workers that build the traffic load only these, not the stations and buildings of index.js
import { large } from './large.js';
import { bikes } from './bikes.js';
import { cars } from './cars.js';
import { transport, bus } from './vehicle.js';
export const VEHICLES = { ...large, ...cars, ...bikes, metrobus: transport(2.55, 3.43, 18, (low) => bus(low)) };
