// Masair traffic reference. No game code reads these proposals yet.
// Haque & Anwar (2024), Pakistan Development Review 63:2, table 5, p.334.
// https://file.pide.org.pk/pdfpdr/2024/325-352.pdf
// MTSSRI reported vehicles and passenger car units (PCU). The table gives no
// survey hours. A full day is an assumption. PCU alone cannot give the mix.
const reported = (vehicles, pcu) => ({
  vehicles, pcu, mix: null, freeKmh: null, turns: null,
});

export const REAL = {
  // Estimated fractions of one day from the Round 19 brief. Quiet is a game setting.
  hourShare: { quiet:null, normal:.055, rush:.08, night:.025 },
  saidpur: {
    // Visual counts in docs/TOWN-FLOW.md. These samples combine directions.
    film: [
      { frame:'saidpur2_01', time:'day', n:30, percent:{ bikes:47, rickshaws:13, cars:33, vans:7 } },
      { frame:'banni_saidpur_01', time:'dusk', n:57, percent:{ bikes:65, rickshaws:12, cars:12, vans:5, other:5 } },
    ],
    north: reported(11881,7864), // To IJP Road
    south: reported(11233,8008),
  },
  jinnah: {
    'north-east': reported(33075,30141), // Jinnah Park to Secretariat
    'south-west': reported(37322,32736),
  },
  seventh: {
    'south-east': reported(19400,17750), // Khayaban-e-Jinnah to Kashmir Highway
    'north-west': reported(17914,16456),
  },
  faisal: {
    'south-east': reported(50605,48160), // Faisal Masjid to Zero Point
    'north-west': reported(72758,66507),
  },
  // The Rawat survey is south of Faizabad. The game covers the other side.
  // Leave the Expressway and other streets without a matching count unassigned.
  murree: {
    // Estimated mean traffic speeds for the worked example only.
    meanKmh: { quiet:null, normal:30, rush:20, night:40 },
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
  // Start at the survey scenarios near Faizabad. Quiet keeps about 60% of normal
  // as in the current fixed counts. No survey value exists for the quiet setting.
  murree: {
    quietOfNormal: .60,
    rushOfEstimate: 1,
    // Compare with the film while moving. Never force a count in front of a rider.
    saddarView: { from:200, to:900, metres:40, moving:5, rickshaws:.4 },
  },
  clearMetres: 1.9,  // Existing WAY in ride/drivers.js.
  standSeconds: 8,   // Review longer normal stops except actual junction waits.
};
