// Masair traffic. Only the Faizabad arrival trial reads these values.
// Haque & Anwar (2024), Pakistan Development Review 63:2, table 5, p.334.
// https://file.pide.org.pk/pdfpdr/2024/325-352.pdf
// MTSSRI reported vehicles and passenger car units (PCU). The table gives no
// survey hours. A full day is an assumption. PCU alone cannot give the mix.
const reported = (vehicles, pcu) => ({
  vehicles, pcu, mix: null, freeKmh: null, turns: null,
});

// Rough bike shares from RIDE in docs/TOWN-FLOW.md. Assume 0.33 to 0.5 PCU
// per bike and 1 per other vehicle. Neither the mix nor the speed was surveyed.
const townCount = (vehicles, pcu, min, max) => ({
  ...reported(vehicles, pcu), estimatedBikePercent:[min, max],
});
const avenueSpeed = () => ({ quiet:null, normal:50, rush:35, night:60 });

export const REAL = {
  // Estimate a share of the day from JICA's 2012 Lahore study, figures 2.5.2 to 2.5.5.
  // Rawalpindi has no hourly split here. Night means one late evening hour.
  hourShare: { quiet:null, normal:.06, rush:.07, night:.025 },
  saidpur: {
    meanKmh: { quiet:null, normal:30, rush:20, night:40 },
    // Visual counts in docs/TOWN-FLOW.md. These samples combine directions.
    film: [
      { frame:'saidpur2_01', time:'day', n:30, percent:{ bikes:47, rickshaws:13, cars:33, vans:7 } },
      { frame:'banni_saidpur_01', time:'dusk', n:57, percent:{ bikes:65, rickshaws:12, cars:12, vans:5, other:5 } },
    ],
    north: townCount(11881,7864,51,68), // To IJP Road
    south: townCount(11233,8008,43,58),
  },
  jinnah: {
    meanKmh: avenueSpeed(),
    'north-east': townCount(33075,30141,13,18), // Jinnah Park to Secretariat
    'south-west': townCount(37322,32736,18,24),
  },
  seventh: {
    meanKmh: avenueSpeed(),
    'south-east': townCount(19400,17750,12,18), // Khayaban-e-Jinnah to Kashmir Highway
    'north-west': townCount(17914,16456,12,18),
  },
  faisal: {
    meanKmh: avenueSpeed(),
    'south-east': townCount(50605,48160,7,10), // Faisal Masjid to Zero Point
    'north-west': townCount(72758,66507,13,18),
  },
  // The Rawat survey is south of Faizabad. The game covers the other side.
  // Leave the Expressway and other streets without a matching count unassigned.
  murree: {
    // Counts by eye in 20 northbound frames on 6 November 2026. A vehicle can appear twice.
    // Keep the film classes intact. The hourly counter groups pickups with vans.
    filmNorth: {
      from:2135, to:4684, frames:20, n:147,
      counts:{ bikes:84, cars:31, rickshaws:12, pickupsAndTrucks:11, wagons:7, cyclesAndCarts:2, buses:0 },
    },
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

// Settings for play. Keep these separate from the survey.
export const GAME = {
  // Start at the survey scenarios near Faizabad. Quiet keeps about 60% of normal
  // as in the current fixed counts. No survey value exists for the quiet setting.
  murree: {
    quietOfNormal: .60,
    rushOfEstimate: 1,
    // Target shares for the mix trial. Apply the northbound film estimate both ways.
    dayMix: { bikes:.57, rickshaws:.09 },
    nightMix: { bikes:.45, rickshaws:.07 }, // Estimated. The film covers daylight only.
    // Estimated km/h without a queue. Drivers slow further behind other vehicles.
    cruiseKmh: { normal:38, rush:29 },
    // Compare with the film while moving. Never force a count in front of a rider.
    saddarView: { from:200, to:900, metres:40, moving:5, rickshaws:.4, bikeShare:.62 },
  },
  clearMetres: 1.9,  // Existing WAY in ride/drivers.js.
  standSeconds: 8,   // Review longer normal stops except actual junction waits.
};
