// How crowded each street is: vehicles for each km of street on a normal day (cars), and people who walk on the road or cross it (folk).
// Estimated from still pictures of street films of 2025 (.pindi-data/ref/town): Banni and Circular Road show about 8 to 14 moving vehicles in one view, most of them bikes.
// Only on the walking strips. The part still open to traffic keeps its usual numbers.
export const WALK = { 'Raja Bazar': 420 };
const CALM = { cars: 52, folk: 0 };
const BUSY = {
  // Raja Bazaar estimates. Leave room for bikes to pass in the three lanes under 3.3 m.
  'Ganj Mandi Road': { cars: 85, folk: 230 },
  'Dalgiran Bazar': { cars: 75, folk: 290 },
  'Namak Mandi Bazar': { cars: 48, folk: 290 },
  'Naswari Bazaar': { cars: 55, folk: 300 },
  'Narankari Bazaar': { cars: 48, folk: 290 },
  'Bohar Bazaar': { cars: 80, folk: 310 },
  'Liaqat Road': { cars: 85, folk: 230 },
  'Sarafa Bazar': { cars: 85, folk: 330 }, 'New Sarafa Bazar': { cars: 75, folk: 310 }, 'Urdu Bazar': { cars: 85, folk: 270 }, 'Landa Bazaar': { cars: 80, folk: 330 }, 'Bazaar Kalan': { cars: 80, folk: 300 }, 'Sootar Gali': { cars: 55, folk: 270 }, 'Tal Wali Gali': { cars: 50, folk: 230 },
  'Circular Road': { cars: 105, folk: 115 }, 'Kohati Bazaar': { cars: 105, folk: 170 }, 'Saidpur Road': { cars: 95, folk: 105 }, 'Jamia Masjid Road': { cars: 90, folk: 120 }, 'Kartarpura Road': { cars: 80, folk: 160 }, 'Commercial Market Road': { cars: 95, folk: 125 },
};
export const busy = S => BUSY[S.name] ?? CALM;
