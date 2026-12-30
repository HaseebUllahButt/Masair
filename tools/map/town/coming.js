// Real roads of the map and modelled places that wait for their ground. deep.mjs lets no house grow there; clear.mjs takes away what the plan put there.
/** half of the asphalt with its walk, then the middle line in x, z */
export const ROADS = [
  // the rest of way 23131119: 7 m wide, with a walk of 0.9 m on each side
  [4.4, [[-551.35, -4100.5], [-515.75, -4112.46], [-487.14, -4124.19], [-440.47, -4144.84], [-402.77, -4155.72], [-367.25, -4162.27], [-287.68, -4176.94], [-190.18, -4173.41], [-175.21, -4172.17], [-123.89, -4165.5], [-99.43, -4162.58], [-28.42, -4152.94], [72.28, -4144.35], [127.73, -4149.04], [168.27, -4165.33], [215.99, -4195.72], [327.09, -4243.31]]],
  // way 833360043, Malik Asif Road
  [3.25, [[268.2, -3476.5], [279.5, -3450.5], [286.7, -3433.9], [290.3, -3410.5], [264.7, -3309.9], [253.2, -3255.8], [240.1, -3205]]]];
/** x and z from, x and z to. On Saidpur Road: Qasr-e-Sultan, Grand Avenue, Masha Allah Mall, D. Watson, Save Mart plaza */
export const PLACES = [[-344, -3135.5, -309, -3105.5], [-339.5, -3203.8, -302, -3163.8], [-217.5, -3730.8, -203.5, -3715.7], [-173.3, -4156, -146.3, -4140.2], [-236.5, -4217.5, -196.5, -4181.5]];
