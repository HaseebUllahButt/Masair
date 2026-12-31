// Real roads of the map and modelled places that wait for their ground. deep.mjs lets no house grow there; clear.mjs takes away what the plan put there.
/** half of the asphalt with its walk, then the middle line in x, z */
export const ROADS = [
  // the rest of way 23131119: 7 m wide, with a walk of 0.9 m on each side
  [4.4, [[-551.35, -4100.5], [-515.75, -4112.46], [-487.14, -4124.19], [-440.47, -4144.84], [-402.77, -4155.72], [-367.25, -4162.27], [-287.68, -4176.94], [-190.18, -4173.41], [-175.21, -4172.17], [-123.89, -4165.5], [-99.43, -4162.58], [-28.42, -4152.94], [72.28, -4144.35], [127.73, -4149.04], [168.27, -4165.33], [215.99, -4195.72], [327.09, -4243.31]]],
  // way 833360043, Malik Asif Road
  [3.25, [[268.2, -3476.5], [279.5, -3450.5], [286.7, -3433.9], [290.3, -3410.5], [264.7, -3309.9], [253.2, -3255.8], [240.1, -3205]]],
  // Road 6, ways 386960879 and 386960880
  [2.15, [[-122.4, -4769.1], [-148.1, -4770.1], [-201.6, -4772.1], [-291.9, -4779.3], [-397.6, -4783.6], [-462.5, -4786.3]]],
  [2.15, [[-122.2, -4780.9], [-176.4, -4781.1], [-289.8, -4789.8], [-383.7, -4794.1], [-396, -4794.7], [-417.5, -4795.6], [-461.3, -4797.6]]],
  // Kashmir Road west of the crossing, ways 1413323781 and 23013588
  [4.15, [[-1365.8, 618.9], [-1380.7, 634.5]]],
  [2.9, [[-1380.7, 634.5], [-1395.4, 649.2], [-1425.7, 680.9], [-1540.3, 797.7], [-1569.6, 828.9], [-1581.2, 846.3]]],
  // Mahfooz Road to the far side of Haider Road, way 264416971
  [4.15, [[-1611.6, -36.3], [-1627.1, -17.9], [-1711.1, 74.4], [-1726.5, 91.3], [-1735.5, 101.1]]],
  // Asghar Mall Road across Saidpur Road on its new line 5 m farther south: four lanes before the crossing, two behind it
  [8.7, [[-295, -3101.3], [-276.4, -3105.9], [-257, -3110.8]]],
  [7.5, [[-296.9, -3100.8], [-315.3, -3095.3], [-334.5, -3089.9], [-363.7, -3082.8]]]];
/** x and z from, x and z to. On Saidpur Road: Qasr-e-Sultan, Grand Avenue, Masha Allah Mall, D. Watson, Save Mart plaza */
export const PLACES = [[-344, -3135.5, -309, -3105.5], [-339.5, -3203.8, -302, -3163.8], [-217.5, -3730.8, -203.5, -3715.7], [-173.3, -4156, -146.3, -4140.2], [-236.5, -4217.5, -196.5, -4181.5]];
/** ground that photos show without houses: guessed houses and the vehicles before them go, poles and bushes stay. Between Qasr-e-Sultan and Grand Avenue (photos of 2024 and 2026) */
export const OPEN = [[-314.8, -3163.9, -302, -3136.9]];
