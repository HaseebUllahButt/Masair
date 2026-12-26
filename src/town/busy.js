// How crowded each street is: vehicles for each km of street on a normal day (cars), and people who walk on the road or cross it (folk).
// Estimated from still pictures of street films of 2025 (.pindi-data/ref/town): Banni and Circular Road show about 8 to 14 moving vehicles in one view, most of them bikes.
const CALM = { cars: 52, folk: 0 };
const BUSY = {
  'Sarafa Bazar': { cars: 85, folk: 330 }, 'New Sarafa Bazar': { cars: 75, folk: 310 }, 'Urdu Bazar': { cars: 85, folk: 270 }, 'Landa Bazaar': { cars: 80, folk: 330 }, 'Bazaar Kalan': { cars: 80, folk: 300 }, 'Sootar Gali': { cars: 55, folk: 270 }, 'Tal Wali Gali': { cars: 50, folk: 230 },
  'Circular Road': { cars: 105, folk: 115 }, 'Kohati Bazaar': { cars: 105, folk: 170 }, 'Saidpur Road': { cars: 95, folk: 105 }, 'Jamia Masjid Road': { cars: 90, folk: 120 }, 'Kartarpura Road': { cars: 80, folk: 160 }, 'Commercial Market Road': { cars: 95, folk: 125 },
};
export const busy = S => BUSY[S.name] ?? CALM;
