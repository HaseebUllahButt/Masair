// How crowded each street is: vehicles for each km of street on a normal day (cars), and people who walk on the road or cross it (folk).
// Estimated from still pictures of street films of 2025 (.pindi-data/ref/town): Banni and Circular Road show about 8 to 14 moving vehicles in one view, most of them bikes.
const CALM = { cars: 52, folk: 0 };
const BUSY = {
  'Sarafa Bazar': { cars: 62, folk: 150 }, 'New Sarafa Bazar': { cars: 40, folk: 145 }, 'Urdu Bazar': { cars: 55, folk: 130 }, 'Landa Bazaar': { cars: 45, folk: 160 }, 'Bazaar Kalan': { cars: 45, folk: 145 }, 'Sootar Gali': { cars: 35, folk: 130 }, 'Tal Wali Gali': { cars: 30, folk: 110 },
  'Circular Road': { cars: 105, folk: 70 }, 'Kohati Bazaar': { cars: 105, folk: 90 }, 'Saidpur Road': { cars: 95, folk: 65 }, 'Jamia Masjid Road': { cars: 90, folk: 70 }, 'Kartarpura Road': { cars: 80, folk: 80 }, 'Commercial Market Road': { cars: 95, folk: 80 },
};
export const busy = S => BUSY[S.name] ?? CALM;

/** a lane of the old bazaar: pale cracked concrete from wall to wall, no asphalt */
export const bazaar = S => ['Sarafa Bazar', 'New Sarafa Bazar', 'Landa Bazaar', 'Bazaar Kalan', 'Sootar Gali', 'Tal Wali Gali'].includes(S.name) && !['primary', 'secondary', 'tertiary'].includes(S.cls);
