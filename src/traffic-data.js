// Masair traffic reference. No game code reads these proposals yet.
// Haque & Anwar (2024), Pakistan Development Review 63:2, table 5, p.334.
// https://file.pide.org.pk/pdfpdr/2024/325-352.pdf
// MTSSRI reported vehicles and passenger car units (PCU). The table gives no
// survey hours. A full day is an assumption. PCU alone cannot give the mix.
const reported = (vehicles, pcu) => ({
  vehicles, pcu, mix: null, freeKmh: null, turns: null,
});

export const REAL = {
  // Estimated share of one day and mean travel speed. Round 19 scenarios.
  // No local quiet hour count. These are not measured free speeds.
  hour: {
    quiet: null,
    normal: { share: .055, kmh: 30 },
    rush: { share: .08, kmh: 20 },
    night: { share: .025, kmh: 40 },
  },
  murree: {
    faizabad: {
      north: reported(46666,42101), // Chandni Chowk to Faizabad
      south: reported(40289,37009),
    },
    saddar: {
      // Estimated moving vehicles within 40 m in 65 northbound film frames.
      // One vehicle can appear in several frames. This is not a line count.
      north: { vehicles:null, pcu:null, mix:null, freeKmh:null, turns:null,
        film:{ frames:65, bikes:3.12, rickshaws:.66, cars:.85, vans:.38, total:5.02 } },
      south: { vehicles:null, pcu:null, mix:null, freeKmh:null, turns:null },
    },
  },
};

// Observations in the street films. Do not use film appearances as arrival rates.
export const BEHAVIOUR = {
  murree: {
    bikesFilter: true, // Bikes pass between cars in a slow row.
    kerbStops: true,   // Passenger vans pull over for fares.
    groups: true,      // There are gaps between groups of vehicles.
  },
};

// Proposed limits for play. Keep these separate from the survey.
export const GAME = {
  clearMetres: 1.9,  // Existing WAY in ride/drivers.js.
  standSeconds: 8,   // Review longer normal stops except actual junction waits.
};
