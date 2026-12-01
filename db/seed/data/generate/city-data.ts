/**
 * Per-city neighborhood specs used by generate/catalog.ts to emit hosts and
 * listings. Streets, postal codes, and coordinates are real for each
 * neighborhood; house numbers are drawn from a plausible range and never a
 * real looked-up address. Anchors are the commute facts that end up in titles
 * (short) and descriptions (long).
 */

export type Anchor = { short: string; long: string };

export type Block = { zip: string; streets: string[] };

export type NeighborhoodSpec = {
  name: string;
  /** Nearest university slug for listings in this neighborhood. */
  university: string;
  blocks: Block[];
  /** Typical house number range for the neighborhood. */
  numbers: [number, number];
  lat: number;
  lng: number;
  /** Half-width of the box pins are scattered in, in degrees. */
  spread: [number, number];
  anchors: Anchor[];
  /** Relative share of the city's new listings. */
  weight: number;
};

export type PriceBands = {
  shared: [number, number];
  private: [number, number];
  2: [number, number];
  3: [number, number];
  4: [number, number];
};

export type CitySpec = {
  slug: string;
  /** New listings to generate. */
  count: number;
  /** Universities hosts can belong to (must have citySlug === slug). */
  hostUniversities: string[];
  unitTypes: string[];
  /** Probability a unit has air conditioning. */
  ac: number;
  parking: number;
  transit: number;
  /** Probability the building has an elevator or gym. */
  building: number;
  /** Monthly prices in dollars. */
  prices: PriceBands;
  neighborhoods: NeighborhoodSpec[];
};

export const CITY_SPECS: CitySpec[] = [
  // ===========================================================================
  // Seattle
  // ===========================================================================
  {
    slug: "seattle",
    count: 14,
    hostUniversities: ["uw"],
    unitTypes: ["apartment", "apartment", "townhouse", "house"],
    ac: 0.3,
    parking: 0.45,
    transit: 0.7,
    building: 0.45,
    prices: {
      shared: [850, 1150],
      private: [1300, 1900],
      2: [2900, 3800],
      3: [3900, 5000],
      4: [4700, 5900],
    },
    neighborhoods: [
      {
        name: "Capitol Hill",
        university: "uw",
        blocks: [
          {
            zip: "98102",
            streets: ["E Olive Way", "Bellevue Ave E", "Summit Ave E", "E Thomas St"],
          },
          { zip: "98122", streets: ["E Pine St", "12th Ave E", "Harvard Ave E", "15th Ave E"] },
        ],
        numbers: [300, 1800],
        lat: 47.6219,
        lng: -122.3207,
        spread: [0.006, 0.008],
        anchors: [
          {
            short: "15 min to Amazon on the streetcar",
            long: "The First Hill streetcar reaches the Amazon campus in South Lake Union in about 15 minutes, and Capitol Hill light rail is one stop from downtown.",
          },
          {
            short: "one light rail stop to downtown",
            long: "Capitol Hill Station is a 5-minute walk and gets you to Westlake in 3 minutes or the UW campus in 6; the QFC on Broadway is on the way.",
          },
          {
            short: "walk to Pike/Pine, bus to Amazon",
            long: "The Pike/Pine bars and the Trader Joe's on Madison are a 5-minute walk, and the 8 bus on Denny reaches South Lake Union in 12 minutes.",
          },
        ],
        weight: 4,
      },
      {
        name: "South Lake Union",
        university: "uw",
        blocks: [
          {
            zip: "98109",
            streets: [
              "Westlake Ave N",
              "Dexter Ave N",
              "Terry Ave N",
              "9th Ave N",
              "Harrison St",
              "Republican St",
            ],
          },
        ],
        numbers: [200, 1300],
        lat: 47.6245,
        lng: -122.338,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "5 min walk to Amazon campus",
            long: "Most Amazon buildings and the Spheres are inside a 5 to 10-minute walk, and the streetcar to Westlake stops at the corner.",
          },
          {
            short: "walk to Amazon, Google, and Meta offices",
            long: "The Amazon, Google, and Meta buildings along Westlake and Boren are all a 10-minute walk; the Whole Foods on Westlake is 5 minutes.",
          },
        ],
        weight: 3,
      },
      {
        name: "University District",
        university: "uw",
        blocks: [
          {
            zip: "98105",
            streets: [
              "NE 45th St",
              "Brooklyn Ave NE",
              "University Way NE",
              "17th Ave NE",
              "NE 50th St",
              "NE 42nd St",
            ],
          },
        ],
        numbers: [1000, 5500],
        lat: 47.661,
        lng: -122.314,
        spread: [0.006, 0.006],
        anchors: [
          {
            short: "8 min walk to UW",
            long: "The UW campus is an 8-minute walk down the Ave, and U District Station reaches South Lake Union or downtown in about 10 minutes.",
          },
          {
            short: "light rail to Amazon in 12 min",
            long: "U District Station is a 5-minute walk and reaches Westlake in 8 minutes; the Amazon campus is 12 minutes door to door.",
          },
        ],
        weight: 3,
      },
      {
        name: "Fremont",
        university: "uw",
        blocks: [
          {
            zip: "98103",
            streets: [
              "N 36th St",
              "Fremont Ave N",
              "Evanston Ave N",
              "N 39th St",
              "Linden Ave N",
              "Woodland Park Ave N",
            ],
          },
        ],
        numbers: [300, 4200],
        lat: 47.651,
        lng: -122.3505,
        spread: [0.005, 0.007],
        anchors: [
          {
            short: "20 min bus to South Lake Union",
            long: "The 62 and 40 buses reach South Lake Union in about 20 minutes, and the Google and Adobe offices in Fremont are a 10-minute walk.",
          },
          {
            short: "walk to the Google Fremont office",
            long: "Google's Fremont campus is a 10-minute walk along the canal, and the PCC on 34th is 5 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "Eastlake",
        university: "uw",
        blocks: [
          {
            zip: "98102",
            streets: [
              "Eastlake Ave E",
              "Franklin Ave E",
              "Boylston Ave E",
              "E Lynn St",
              "Yale Ave E",
            ],
          },
        ],
        numbers: [1800, 3200],
        lat: 47.642,
        lng: -122.326,
        spread: [0.005, 0.004],
        anchors: [
          {
            short: "15 min walk to South Lake Union",
            long: "Eastlake Ave is a straight 15-minute walk or 5-minute bike down to the Amazon and Meta buildings in South Lake Union, and the 70 bus runs every 10 minutes.",
          },
        ],
        weight: 2,
      },
    ],
  },

  // ===========================================================================
  // Boston (Cambridge)
  // ===========================================================================
  {
    slug: "boston",
    count: 13,
    hostUniversities: ["mit", "harvard", "boston-university", "northeastern"],
    unitTypes: ["apartment", "flat", "triple-decker unit", "apartment"],
    ac: 0.5,
    parking: 0.2,
    transit: 0.8,
    building: 0.3,
    prices: {
      shared: [950, 1250],
      private: [1400, 2000],
      2: [3400, 4300],
      3: [4300, 5500],
      4: [5200, 6500],
    },
    neighborhoods: [
      {
        name: "Central Square",
        university: "mit",
        blocks: [
          {
            zip: "02139",
            streets: [
              "Massachusetts Ave",
              "Western Ave",
              "River St",
              "Pearl St",
              "Magazine St",
              "Prospect St",
              "Brookline St",
              "Green St",
            ],
          },
        ],
        numbers: [20, 600],
        lat: 42.3647,
        lng: -71.103,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "10 min walk to MIT",
            long: "MIT's main campus is a 10-minute walk down Mass Ave, and the Kendall Square biotech offices are one Red Line stop.",
          },
          {
            short: "Red Line, 5 min to Kendall",
            long: "Central Station on the Red Line reaches Kendall in 3 minutes and Downtown Crossing in 12; the H Mart and Whole Foods on Mass Ave are a 5-minute walk.",
          },
        ],
        weight: 3,
      },
      {
        name: "Kendall Square",
        university: "mit",
        blocks: [
          {
            zip: "02142",
            streets: [
              "Third St",
              "Binney St",
              "Cardinal Medeiros Ave",
              "Broadway",
              "Hurley St",
              "Sixth St",
            ],
          },
        ],
        numbers: [20, 400],
        lat: 42.3665,
        lng: -71.0895,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "5 min walk to Kendall offices",
            long: "Google, Amazon, and the Biogen and Moderna buildings are inside a 5-minute walk, and Kendall/MIT on the Red Line is at the corner.",
          },
          {
            short: "walk to MIT and the biotech offices",
            long: "MIT's east campus is a 5-minute walk and the Broad and Whitehead institutes are 8; the CambridgeSide Trader Joe's is 10 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "Harvard Square",
        university: "harvard",
        blocks: [
          {
            zip: "02138",
            streets: [
              "Oxford St",
              "Kirkland St",
              "Mt Auburn St",
              "Garden St",
              "Bow St",
              "Concord Ave",
              "Trowbridge St",
            ],
          },
        ],
        numbers: [10, 400],
        lat: 42.3736,
        lng: -71.119,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "6 min walk to Harvard Yard",
            long: "Harvard Yard is a 6-minute walk, and the Red Line reaches Kendall in 5 minutes and Downtown Crossing in 15.",
          },
          {
            short: "Red Line to Kendall in 5 min",
            long: "Harvard Station is a 5-minute walk and reaches the Kendall offices in 5 minutes; the Harvard science buildings on Oxford St are 3 minutes.",
          },
        ],
        weight: 3,
      },
      {
        name: "Allston",
        university: "boston-university",
        blocks: [
          {
            zip: "02134",
            streets: [
              "Commonwealth Ave",
              "Brighton Ave",
              "Harvard Ave",
              "Gardner St",
              "Linden St",
              "Ashford St",
              "Pratt St",
            ],
          },
        ],
        numbers: [10, 1300],
        lat: 42.3535,
        lng: -71.132,
        spread: [0.005, 0.007],
        anchors: [
          {
            short: "Green Line B to BU in 10 min",
            long: "The Green Line B at Harvard Ave reaches BU in 10 minutes and Copley in 25; the Harvard Business School campus is a 15-minute walk.",
          },
          {
            short: "15 min walk to Harvard Business School",
            long: "Harvard's Allston campus and the Science and Engineering Complex are a 15-minute walk, and the 66 bus reaches Harvard Square in 12 minutes.",
          },
        ],
        weight: 3,
      },
      {
        name: "Fenway",
        university: "northeastern",
        blocks: [
          {
            zip: "02215",
            streets: [
              "Park Dr",
              "Peterborough St",
              "Queensberry St",
              "Kilmarnock St",
              "Jersey St",
              "Boylston St",
            ],
          },
        ],
        numbers: [20, 1400],
        lat: 42.343,
        lng: -71.099,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "10 min walk to Longwood labs",
            long: "The Longwood Medical Area hospitals and labs are a 10-minute walk, and Northeastern's campus is 12; the Green Line D at Fenway reaches Kendall via Park St in 25 minutes.",
          },
        ],
        weight: 2,
      },
    ],
  },

  // ===========================================================================
  // New York (additions)
  // ===========================================================================
  {
    slug: "new-york",
    count: 6,
    hostUniversities: ["nyu", "columbia"],
    unitTypes: ["walk-up", "apartment", "walk-up"],
    ac: 0.8,
    parking: 0.02,
    transit: 0.95,
    building: 0.35,
    prices: {
      shared: [1000, 1400],
      private: [1600, 2300],
      2: [4200, 5600],
      3: [5500, 7400],
      4: [6500, 8500],
    },
    neighborhoods: [
      {
        name: "East Village",
        university: "nyu",
        blocks: [
          { zip: "10009", streets: ["E 10th St", "Avenue B", "E 12th St", "E 4th St"] },
          { zip: "10003", streets: ["E 9th St", "St Marks Pl", "E 13th St"] },
        ],
        numbers: [200, 640],
        lat: 40.7275,
        lng: -73.9815,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "L and 6 trains to Midtown in 20 min",
            long: "The 6 at Astor Place and the L at 1st Ave reach Midtown and Hudson Square in 20 minutes, and the NYU campus is a 10-minute walk.",
          },
        ],
        weight: 2,
      },
      {
        name: "Williamsburg",
        university: "nyu",
        blocks: [
          {
            zip: "11211",
            streets: ["N 7th St", "Roebling St", "Driggs Ave", "Berry St", "S 4th St"],
          },
        ],
        numbers: [100, 450],
        lat: 40.7145,
        lng: -73.9565,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "L train to Union Square in 10 min",
            long: "The L at Bedford Ave reaches Union Square in 10 minutes and 8th Ave in 20; Google's Chelsea office is 25 minutes door to door.",
          },
        ],
        weight: 1,
      },
      {
        name: "Astoria",
        university: "columbia",
        blocks: [
          { zip: "11106", streets: ["36th Ave", "33rd St", "Broadway"] },
          { zip: "11105", streets: ["Ditmars Blvd", "23rd Ave", "41st St"] },
        ],
        numbers: [2100, 3800],
        lat: 40.766,
        lng: -73.921,
        spread: [0.006, 0.006],
        anchors: [
          {
            short: "N and W to Midtown in 20 min",
            long: "The N and W at 30th Ave reach Times Square in about 20 minutes, and the Trader Joe's on 31st St is a short walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "Morningside Heights",
        university: "columbia",
        blocks: [
          {
            zip: "10027",
            streets: ["W 113th St", "Claremont Ave", "Riverside Dr", "W 120th St", "Amsterdam Ave"],
          },
        ],
        numbers: [400, 620],
        lat: 40.809,
        lng: -73.962,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "5 min walk to Columbia, 1 train",
            long: "Columbia's Morningside campus is a 5-minute walk, and the 1 train at 116th St reaches Times Square in 20 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Long Island City",
        university: "nyu",
        blocks: [
          { zip: "11101", streets: ["44th Dr", "Jackson Ave", "45th Rd", "21st St", "Purves St"] },
        ],
        numbers: [2100, 4500],
        lat: 40.7465,
        lng: -73.9445,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "7 and E trains to Midtown in 10 min",
            long: "Court Square has the 7, E, M, and G, which puts Grand Central 10 minutes away; the JPMorgan and Amazon offices in LIC are a short walk.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // San Francisco (additions)
  // ===========================================================================
  {
    slug: "san-francisco",
    count: 6,
    hostUniversities: ["ucsf", "usf", "stanford"],
    unitTypes: ["flat", "apartment", "Edwardian flat"],
    ac: 0.05,
    parking: 0.25,
    transit: 0.85,
    building: 0.3,
    prices: {
      shared: [1000, 1300],
      private: [1500, 2200],
      2: [4400, 5600],
      3: [5800, 7600],
      4: [7000, 9000],
    },
    neighborhoods: [
      {
        name: "Mission",
        university: "ucsf",
        blocks: [
          {
            zip: "94110",
            streets: ["Shotwell St", "S Van Ness Ave", "Capp St", "Dolores St", "24th St"],
          },
        ],
        numbers: [400, 3400],
        lat: 37.7565,
        lng: -122.4175,
        spread: [0.006, 0.005],
        anchors: [
          {
            short: "BART to downtown in 10 min",
            long: "16th St Mission BART reaches Montgomery in 10 minutes, and the Salesforce and Stripe offices around Mission Bay are 20 minutes on the 22 bus.",
          },
        ],
        weight: 2,
      },
      {
        name: "Potrero Hill",
        university: "ucsf",
        blocks: [
          {
            zip: "94107",
            streets: ["Rhode Island St", "De Haro St", "18th St", "Kansas St", "Arkansas St"],
          },
        ],
        numbers: [300, 1400],
        lat: 37.7605,
        lng: -122.4005,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "10 min bike to Mission Bay",
            long: "The UCSF Mission Bay campus and the Dropbox and Uber buildings are a 10-minute bike ride, and the 22 and 48 stop at the corner.",
          },
        ],
        weight: 1,
      },
      {
        name: "NoPa",
        university: "usf",
        blocks: [
          {
            zip: "94117",
            streets: ["Fulton St", "McAllister St", "Baker St", "Grove St", "Lyon St"],
          },
        ],
        numbers: [800, 2000],
        lat: 37.7755,
        lng: -122.4405,
        spread: [0.004, 0.006],
        anchors: [
          {
            short: "5 Fulton to Market St in 15 min",
            long: "The 5 Fulton reaches Market St in 15 minutes and the USF campus is a 10-minute walk; the Panhandle is at the end of the block.",
          },
        ],
        weight: 1,
      },
      {
        name: "Inner Richmond",
        university: "usf",
        blocks: [
          { zip: "94118", streets: ["Clement St", "Balboa St", "8th Ave", "Anza St", "6th Ave"] },
        ],
        numbers: [200, 900],
        lat: 37.7805,
        lng: -122.4655,
        spread: [0.004, 0.006],
        anchors: [
          {
            short: "38R Geary to downtown in 25 min",
            long: "The 38R Geary reaches downtown in 25 minutes and the UCSF Parnassus campus is 15 minutes on the 44; Golden Gate Park is two blocks south.",
          },
        ],
        weight: 1,
      },
      {
        name: "Hayes Valley",
        university: "stanford",
        blocks: [
          { zip: "94102", streets: ["Laguna St", "Fell St", "Page St", "Oak St", "Octavia St"] },
        ],
        numbers: [200, 700],
        lat: 37.7745,
        lng: -122.4255,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "10 min walk to Civic Center BART",
            long: "Civic Center BART is a 10-minute walk, and the N Judah at Van Ness reaches downtown in 10 minutes or the Sunset in 20.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Chicago (additions)
  // ===========================================================================
  {
    slug: "chicago",
    count: 6,
    hostUniversities: ["uchicago", "northwestern", "uic", "depaul"],
    unitTypes: ["apartment", "greystone unit", "walk-up", "apartment"],
    ac: 0.75,
    parking: 0.3,
    transit: 0.85,
    building: 0.35,
    prices: {
      shared: [650, 900],
      private: [1000, 1500],
      2: [2600, 3500],
      3: [3300, 4300],
      4: [3900, 5000],
    },
    neighborhoods: [
      {
        name: "Lakeview",
        university: "depaul",
        blocks: [
          {
            zip: "60657",
            streets: [
              "W Belmont Ave",
              "W Roscoe St",
              "N Southport Ave",
              "W Barry Ave",
              "N Clark St",
            ],
          },
        ],
        numbers: [800, 3500],
        lat: 41.94,
        lng: -87.66,
        spread: [0.006, 0.008],
        anchors: [
          {
            short: "Red Line, 25 min to the Loop",
            long: "The Red Line at Belmont reaches the Loop in 25 minutes, and Wrigley Field is a 10-minute walk, which matters on game days.",
          },
        ],
        weight: 1,
      },
      {
        name: "West Loop",
        university: "uic",
        blocks: [
          {
            zip: "60607",
            streets: [
              "W Randolph St",
              "N Morgan St",
              "W Washington Blvd",
              "N Peoria St",
              "W Monroe St",
            ],
          },
        ],
        numbers: [800, 1300],
        lat: 41.8835,
        lng: -87.6525,
        spread: [0.004, 0.006],
        anchors: [
          {
            short: "walk to Fulton Market offices",
            long: "Google, McDonald's, and most Fulton Market offices are a 5 to 10-minute walk, the Morgan Green and Pink Line stop is at the corner, and UIC is 15 minutes on foot.",
          },
        ],
        weight: 2,
      },
      {
        name: "Logan Square",
        university: "depaul",
        blocks: [
          {
            zip: "60647",
            streets: [
              "N Milwaukee Ave",
              "W Logan Blvd",
              "N Kedzie Ave",
              "W Fullerton Ave",
              "N Spaulding Ave",
            ],
          },
        ],
        numbers: [2200, 3400],
        lat: 41.925,
        lng: -87.705,
        spread: [0.006, 0.007],
        anchors: [
          {
            short: "Blue Line, 20 min to the Loop",
            long: "The Blue Line at Logan Square reaches the Loop in 20 minutes, and the 606 trail is two blocks away.",
          },
        ],
        weight: 1,
      },
      {
        name: "Hyde Park",
        university: "uchicago",
        blocks: [
          { zip: "60637", streets: ["S Woodlawn Ave", "S University Ave", "E 57th St"] },
          { zip: "60615", streets: ["E 53rd St", "S Blackstone Ave", "S Harper Ave"] },
        ],
        numbers: [1200, 5700],
        lat: 41.7985,
        lng: -87.592,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "Metra to the Loop in 20 min",
            long: "UChicago's main quad is a 10-minute walk, and the Metra Electric at 55th reaches Millennium Station in 20 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Lincoln Park",
        university: "depaul",
        blocks: [
          {
            zip: "60614",
            streets: [
              "W Fullerton Ave",
              "W Armitage Ave",
              "N Sheffield Ave",
              "W Webster Ave",
              "N Racine Ave",
            ],
          },
        ],
        numbers: [900, 2500],
        lat: 41.922,
        lng: -87.654,
        spread: [0.005, 0.007],
        anchors: [
          {
            short: "Brown Line to the Loop in 20 min",
            long: "The Brown Line at Fullerton reaches the Loop in 20 minutes, and DePaul's campus is a 5-minute walk.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // San Jose (additions)
  // ===========================================================================
  {
    slug: "san-jose",
    count: 2,
    hostUniversities: ["san-jose-state", "santa-clara"],
    unitTypes: ["apartment", "condo"],
    ac: 0.9,
    parking: 0.9,
    transit: 0.5,
    building: 0.5,
    prices: {
      shared: [750, 950],
      private: [1150, 1600],
      2: [3000, 3800],
      3: [3900, 4900],
      4: [4600, 5600],
    },
    neighborhoods: [
      {
        name: "Downtown",
        university: "san-jose-state",
        blocks: [{ zip: "95112", streets: ["S 3rd St", "S 4th St", "E William St", "S 11th St"] }],
        numbers: [100, 600],
        lat: 37.3335,
        lng: -121.885,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "6 min walk to SJSU",
            long: "SJSU is a 6-minute walk, Diridon Station is 15 minutes, and the Adobe towers are 10 minutes on foot.",
          },
        ],
        weight: 1,
      },
      {
        name: "Willow Glen",
        university: "san-jose-state",
        blocks: [
          { zip: "95125", streets: ["Lincoln Ave", "Minnesota Ave", "Willow St", "Bird Ave"] },
        ],
        numbers: [800, 1700],
        lat: 37.3076,
        lng: -121.89,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "10 min drive to downtown offices",
            long: "Lincoln Ave's cafes and the Safeway are a 5-minute walk, and the Adobe and Zoom offices downtown are a 10-minute drive or 20 minutes on the 25 bus.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Berkeley (additions)
  // ===========================================================================
  {
    slug: "berkeley",
    count: 2,
    hostUniversities: ["uc-berkeley"],
    unitTypes: ["apartment", "house", "flat"],
    ac: 0.1,
    parking: 0.4,
    transit: 0.6,
    building: 0.2,
    prices: {
      shared: [800, 1050],
      private: [1250, 1750],
      2: [3400, 4200],
      3: [4600, 5800],
      4: [5400, 6800],
    },
    neighborhoods: [
      {
        name: "Southside",
        university: "uc-berkeley",
        blocks: [
          { zip: "94704", streets: ["Haste St", "Channing Way", "Durant Ave", "Hillegass Ave"] },
        ],
        numbers: [2200, 2700],
        lat: 37.8665,
        lng: -122.2555,
        spread: [0.003, 0.005],
        anchors: [
          {
            short: "5 min walk to Sproul Plaza",
            long: "Sproul Plaza and the main campus are a 5-minute walk, and Downtown Berkeley BART is 12 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Elmwood",
        university: "uc-berkeley",
        blocks: [
          { zip: "94705", streets: ["Ashby Ave", "Benvenue Ave", "Regent St", "Stuart St"] },
        ],
        numbers: [2500, 3000],
        lat: 37.8595,
        lng: -122.2525,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "15 min walk to campus, Ashby BART close",
            long: "Campus is a 15-minute walk up College Ave, and Ashby BART reaches San Francisco in 30 minutes.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Champaign-Urbana (additions)
  // ===========================================================================
  {
    slug: "champaign-urbana",
    count: 4,
    hostUniversities: ["uiuc"],
    unitTypes: ["apartment", "house", "apartment"],
    ac: 0.9,
    parking: 0.7,
    transit: 0.6,
    building: 0.3,
    prices: {
      shared: [350, 500],
      private: [550, 800],
      2: [1300, 1800],
      3: [1700, 2400],
      4: [2000, 2800],
    },
    neighborhoods: [
      {
        name: "Campustown",
        university: "uiuc",
        blocks: [
          {
            zip: "61820",
            streets: ["E John St", "S 4th St", "E Daniel St", "S 6th St", "E Chalmers St"],
          },
        ],
        numbers: [100, 700],
        lat: 40.1095,
        lng: -88.2355,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "5 min walk to the Quad",
            long: "The Main Quad is a 5-minute walk and the Siebel Center is 8; the 22 Illini stops at the corner.",
          },
        ],
        weight: 2,
      },
      {
        name: "Urbana",
        university: "uiuc",
        blocks: [
          {
            zip: "61801",
            streets: ["W Oregon St", "W Illinois St", "S Lincoln Ave", "W Main St", "W Elm St"],
          },
        ],
        numbers: [300, 1100],
        lat: 40.108,
        lng: -88.222,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "8 min walk to engineering campus",
            long: "The engineering quad and Grainger Library are an 8-minute walk, and Urbana's Saturday market is 10 minutes the other way.",
          },
        ],
        weight: 1,
      },
      {
        name: "Downtown Champaign",
        university: "uiuc",
        blocks: [
          { zip: "61820", streets: ["N Neil St", "E Main St", "S Randolph St", "E Clark St"] },
        ],
        numbers: [100, 500],
        lat: 40.118,
        lng: -88.243,
        spread: [0.003, 0.004],
        anchors: [
          {
            short: "10 min bus to campus",
            long: "Campus is a 10-minute ride on the 5 Green, and the Amtrak station with trains to Chicago is a 5-minute walk.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Austin
  // ===========================================================================
  {
    slug: "austin",
    count: 12,
    hostUniversities: ["ut-austin"],
    unitTypes: ["apartment", "apartment", "duplex", "bungalow", "house"],
    ac: 0.98,
    parking: 0.8,
    transit: 0.4,
    building: 0.45,
    prices: {
      shared: [600, 850],
      private: [900, 1400],
      2: [2100, 2900],
      3: [2700, 3600],
      4: [3300, 4400],
    },
    neighborhoods: [
      {
        name: "West Campus",
        university: "ut-austin",
        blocks: [
          {
            zip: "78705",
            streets: [
              "W 24th St",
              "Rio Grande St",
              "Nueces St",
              "San Gabriel St",
              "W 22nd St",
              "Leon St",
              "Pearl St",
              "W 26th St",
            ],
          },
        ],
        numbers: [600, 2800],
        lat: 30.288,
        lng: -97.747,
        spread: [0.005, 0.004],
        anchors: [
          {
            short: "5 min walk to UT",
            long: "The UT campus is a 5-minute walk down 24th St, and the 803 bus on Guadalupe reaches the Domain tech offices in 35 minutes.",
          },
          {
            short: "walk to UT, bus downtown in 10",
            long: "Campus is a 5-minute walk and the 1 and 801 buses on Guadalupe reach the downtown offices in 10 minutes; the Target on Guadalupe is at the corner.",
          },
        ],
        weight: 4,
      },
      {
        name: "Hyde Park",
        university: "ut-austin",
        blocks: [
          {
            zip: "78751",
            streets: ["Avenue B", "Duval St", "E 45th St", "Speedway", "Avenue G", "E 38th St"],
          },
        ],
        numbers: [3800, 4700],
        lat: 30.306,
        lng: -97.728,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "10 min bike to UT",
            long: "The UT campus is a 10-minute bike ride down Speedway, and the 7 bus on Duval reaches downtown in 20 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "East Austin",
        university: "ut-austin",
        blocks: [
          {
            zip: "78702",
            streets: [
              "E 6th St",
              "E Cesar Chavez St",
              "Chicon St",
              "E 12th St",
              "Comal St",
              "Holly St",
              "E 7th St",
            ],
          },
        ],
        numbers: [1100, 2400],
        lat: 30.263,
        lng: -97.723,
        spread: [0.006, 0.007],
        anchors: [
          {
            short: "15 min walk to downtown",
            long: "Downtown and the Oracle campus on the lake are a 15-minute walk or a short ride on the 4 bus, and the Plaza Saltillo rail stop is 5 minutes away.",
          },
          {
            short: "Plaza Saltillo rail to downtown",
            long: "The Plaza Saltillo rail stop reaches downtown in 5 minutes, and the Whole Foods on 5th St is a 10-minute walk.",
          },
        ],
        weight: 2,
      },
      {
        name: "Bouldin Creek",
        university: "ut-austin",
        blocks: [
          {
            zip: "78704",
            streets: [
              "S 1st St",
              "W Mary St",
              "Bouldin Ave",
              "W Annie St",
              "S 5th St",
              "Elizabeth St",
            ],
          },
        ],
        numbers: [900, 2200],
        lat: 30.247,
        lng: -97.754,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "20 min walk across the river to downtown",
            long: "Downtown offices are a 20-minute walk across the South First bridge, and the shops on South Congress are 5 minutes away.",
          },
        ],
        weight: 2,
      },
      {
        name: "Mueller",
        university: "ut-austin",
        blocks: [
          {
            zip: "78723",
            streets: ["Berkman Dr", "Mattie St", "Philomena St", "Zach Scott St", "Tom Miller St"],
          },
        ],
        numbers: [1800, 4600],
        lat: 30.301,
        lng: -97.705,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "15 min drive to the Domain or downtown",
            long: "Downtown and the Domain are both a 15 to 20-minute drive, and the HEB and the Thinkery are a 5-minute walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "The Domain",
        university: "ut-austin",
        blocks: [
          {
            zip: "78758",
            streets: [
              "Rock Rose Ave",
              "Alterra Pkwy",
              "Domain Dr",
              "Kramer Ln",
              "Esperanza Crossing",
            ],
          },
        ],
        numbers: [3000, 11800],
        lat: 30.402,
        lng: -97.724,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "walk to Amazon and Indeed at the Domain",
            long: "The Amazon, Indeed, and Meta offices at the Domain are a 5 to 10-minute walk, and the Kramer rail station reaches downtown in 25 minutes.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Washington, DC
  // ===========================================================================
  {
    slug: "washington-dc",
    count: 12,
    hostUniversities: ["gwu", "georgetown"],
    unitTypes: ["rowhouse apartment", "apartment", "English basement", "apartment"],
    ac: 0.95,
    parking: 0.15,
    transit: 0.9,
    building: 0.45,
    prices: {
      shared: [850, 1150],
      private: [1300, 1900],
      2: [3200, 4200],
      3: [4000, 5300],
      4: [4800, 6200],
    },
    neighborhoods: [
      {
        name: "Dupont Circle",
        university: "gwu",
        blocks: [
          {
            zip: "20009",
            streets: ["17th St NW", "Q St NW", "R St NW", "Swann St NW", "Corcoran St NW"],
          },
          { zip: "20036", streets: ["19th St NW", "New Hampshire Ave NW"] },
        ],
        numbers: [1500, 2100],
        lat: 38.9115,
        lng: -77.0415,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "Red Line to Union Station in 10 min",
            long: "Dupont Circle Metro on the Red Line reaches Farragut in 2 minutes and Union Station in 10, and most K Street offices are a 15-minute walk.",
          },
          {
            short: "15 min walk to K Street",
            long: "K Street and the World Bank are a 15-minute walk, and the Safeway on 17th St is 5 minutes.",
          },
        ],
        weight: 3,
      },
      {
        name: "Foggy Bottom",
        university: "gwu",
        blocks: [
          {
            zip: "20037",
            streets: [
              "F St NW",
              "25th St NW",
              "I St NW",
              "24th St NW",
              "Virginia Ave NW",
              "H St NW",
            ],
          },
        ],
        numbers: [2000, 2600],
        lat: 38.899,
        lng: -77.051,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "walk to GW, State, and the World Bank",
            long: "GW's campus, the State Department, and the World Bank are all inside a 10-minute walk, and Foggy Bottom Metro has the Blue, Orange, and Silver lines.",
          },
        ],
        weight: 2,
      },
      {
        name: "Columbia Heights",
        university: "gwu",
        blocks: [
          {
            zip: "20010",
            streets: [
              "Irving St NW",
              "Kenyon St NW",
              "Park Rd NW",
              "13th St NW",
              "Harvard St NW",
              "Lamont St NW",
              "11th St NW",
            ],
          },
        ],
        numbers: [1300, 3500],
        lat: 38.929,
        lng: -77.031,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "Green Line to Gallery Place in 10 min",
            long: "Columbia Heights Metro on the Green and Yellow lines reaches Gallery Place in 10 minutes and L'Enfant Plaza in 15; the Giant and Target are at the station.",
          },
        ],
        weight: 2,
      },
      {
        name: "Navy Yard",
        university: "gwu",
        blocks: [
          {
            zip: "20003",
            streets: [
              "M St SE",
              "Tingey St SE",
              "1st St SE",
              "Half St SE",
              "L St SE",
              "New Jersey Ave SE",
            ],
          },
        ],
        numbers: [100, 1300],
        lat: 38.876,
        lng: -77.003,
        spread: [0.003, 0.005],
        anchors: [
          {
            short: "5 min walk to DOT and Navy Yard offices",
            long: "The Department of Transportation and the Navy Yard offices are a 5-minute walk, and Capitol Hill is 15 minutes on foot; the Whole Foods on H St SE is 5 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Capitol Hill",
        university: "georgetown",
        blocks: [
          {
            zip: "20002",
            streets: ["A St NE", "Massachusetts Ave NE", "Constitution Ave NE", "6th St NE"],
          },
          { zip: "20003", streets: ["6th St SE", "C St SE", "8th St SE", "E Capitol St SE"] },
        ],
        numbers: [200, 900],
        lat: 38.888,
        lng: -76.995,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "10 min walk to the House offices",
            long: "The House office buildings and the Capitol are a 10-minute walk, and Eastern Market Metro on the Blue, Orange, and Silver lines is 5 minutes away.",
          },
        ],
        weight: 2,
      },
      {
        name: "Georgetown",
        university: "georgetown",
        blocks: [
          {
            zip: "20007",
            streets: [
              "O St NW",
              "Prospect St NW",
              "35th St NW",
              "Dumbarton St NW",
              "N St NW",
              "33rd St NW",
            ],
          },
        ],
        numbers: [1200, 3600],
        lat: 38.908,
        lng: -77.07,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "walk to Georgetown University",
            long: "Georgetown's campus is a 10-minute walk, and the G2 and Circulator buses reach Dupont and Foggy Bottom in 15 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Shaw",
        university: "gwu",
        blocks: [
          {
            zip: "20001",
            streets: [
              "7th St NW",
              "R St NW",
              "Rhode Island Ave NW",
              "9th St NW",
              "T St NW",
              "Florida Ave NW",
            ],
          },
        ],
        numbers: [600, 2000],
        lat: 38.913,
        lng: -77.022,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "Green Line, 8 min to Gallery Place",
            long: "Shaw-Howard Metro reaches Gallery Place in 8 minutes, and Howard University is a 10-minute walk.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Atlanta
  // ===========================================================================
  {
    slug: "atlanta",
    count: 9,
    hostUniversities: ["georgia-tech", "emory"],
    unitTypes: ["apartment", "apartment", "townhouse", "house"],
    ac: 0.99,
    parking: 0.85,
    transit: 0.45,
    building: 0.5,
    prices: {
      shared: [600, 800],
      private: [900, 1350],
      2: [2100, 2900],
      3: [2700, 3600],
      4: [3200, 4300],
    },
    neighborhoods: [
      {
        name: "Midtown",
        university: "georgia-tech",
        blocks: [
          {
            zip: "30308",
            streets: [
              "Juniper St NE",
              "Piedmont Ave NE",
              "Myrtle St NE",
              "7th St NE",
              "Peachtree St NE",
            ],
          },
          { zip: "30309", streets: ["10th St NE", "West Peachtree St NW", "Spring St NW"] },
        ],
        numbers: [600, 1100],
        lat: 33.783,
        lng: -84.383,
        spread: [0.006, 0.005],
        anchors: [
          {
            short: "5 min walk to Tech Square",
            long: "Tech Square and the Microsoft, NCR, and Google offices are a 5 to 10-minute walk, and the Midtown train station is 5 minutes.",
          },
          {
            short: "10 min walk to Georgia Tech",
            long: "The Georgia Tech campus is a 10-minute walk across the connector, and the Publix on Piedmont is 5 minutes.",
          },
        ],
        weight: 3,
      },
      {
        name: "Home Park",
        university: "georgia-tech",
        blocks: [
          {
            zip: "30318",
            streets: [
              "State St NW",
              "Hemphill Ave NW",
              "Holly St NW",
              "10th St NW",
              "Atlantic Dr NW",
              "Center St NW",
            ],
          },
        ],
        numbers: [900, 1200],
        lat: 33.784,
        lng: -84.405,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "6 min walk to Georgia Tech",
            long: "The Georgia Tech campus is a 6-minute walk, and the Atlantic Station grocery and shops are 10 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "Old Fourth Ward",
        university: "georgia-tech",
        blocks: [
          {
            zip: "30312",
            streets: [
              "Ralph McGill Blvd NE",
              "Highland Ave NE",
              "North Ave NE",
              "Glen Iris Dr NE",
              "Irwin St NE",
              "Auburn Ave NE",
            ],
          },
        ],
        numbers: [300, 700],
        lat: 33.764,
        lng: -84.368,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "BeltLine to Ponce City Market in 10",
            long: "Ponce City Market and the BeltLine are a 10-minute walk, and the Coca-Cola and Georgia-Pacific offices downtown are 15 minutes on the 2 bus.",
          },
        ],
        weight: 1,
      },
      {
        name: "West Midtown",
        university: "georgia-tech",
        blocks: [
          {
            zip: "30318",
            streets: [
              "Howell Mill Rd NW",
              "Brady Ave NW",
              "Marietta St NW",
              "14th St NW",
              "Huff Rd NW",
            ],
          },
        ],
        numbers: [800, 1500],
        lat: 33.783,
        lng: -84.413,
        spread: [0.005, 0.004],
        anchors: [
          {
            short: "10 min bike to Georgia Tech",
            long: "Georgia Tech is a 10-minute bike ride down 10th St and Tech Square 15, and the Publix on Howell Mill is a 5-minute walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "Virginia-Highland",
        university: "emory",
        blocks: [
          {
            zip: "30306",
            streets: [
              "N Highland Ave NE",
              "Virginia Ave NE",
              "Barnett St NE",
              "Greenwood Ave NE",
              "Adair Ave NE",
            ],
          },
        ],
        numbers: [700, 1100],
        lat: 33.78,
        lng: -84.355,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "15 min bike on the BeltLine to Midtown",
            long: "Midtown offices are a 15-minute bike ride on the BeltLine, and Emory's campus is 10 minutes on the 6 bus.",
          },
        ],
        weight: 1,
      },
      {
        name: "Inman Park",
        university: "emory",
        blocks: [
          {
            zip: "30307",
            streets: [
              "Edgewood Ave NE",
              "Elizabeth St NE",
              "Hurt St NE",
              "Euclid Ave NE",
              "Waverly Way NE",
            ],
          },
        ],
        numbers: [200, 900],
        lat: 33.757,
        lng: -84.353,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "8 min train ride to downtown",
            long: "Inman Park station reaches Five Points in 8 minutes and Midtown in 15 with one change, and Krog Street Market is a 5-minute walk.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Denver
  // ===========================================================================
  {
    slug: "denver",
    count: 8,
    hostUniversities: ["cu-denver", "university-of-denver"],
    unitTypes: ["apartment", "apartment", "duplex", "house"],
    ac: 0.7,
    parking: 0.7,
    transit: 0.5,
    building: 0.4,
    prices: {
      shared: [650, 900],
      private: [1000, 1450],
      2: [2300, 3100],
      3: [2900, 3800],
      4: [3500, 4500],
    },
    neighborhoods: [
      {
        name: "Capitol Hill",
        university: "cu-denver",
        blocks: [
          { zip: "80203", streets: ["Pearl St", "Grant St", "Logan St", "Washington St"] },
          { zip: "80218", streets: ["E 13th Ave", "Ogden St", "E 11th Ave"] },
        ],
        numbers: [800, 1500],
        lat: 39.736,
        lng: -104.978,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "15 min walk to downtown offices",
            long: "Downtown and the 16th Street Mall are a 15-minute walk, and the 15 bus on Colfax reaches Union Station in 10 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "LoHi",
        university: "cu-denver",
        blocks: [
          {
            zip: "80211",
            streets: [
              "W 32nd Ave",
              "Tejon St",
              "Zuni St",
              "Boulder St",
              "W 30th Ave",
              "Umatilla St",
            ],
          },
        ],
        numbers: [1500, 3400],
        lat: 39.761,
        lng: -105.01,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "walk across the bridge to Union Station",
            long: "Union Station and the downtown offices are a 15-minute walk across the Highland Bridge, and the Platte River trail is at the bottom of the hill.",
          },
        ],
        weight: 1,
      },
      {
        name: "RiNo",
        university: "cu-denver",
        blocks: [
          {
            zip: "80205",
            streets: ["Larimer St", "Walnut St", "Blake St", "Brighton Blvd", "27th St", "33rd St"],
          },
        ],
        numbers: [2500, 3600],
        lat: 39.763,
        lng: -104.978,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "A Line, 3 min to Union Station",
            long: "The 38th and Blake station reaches Union Station in 3 minutes on the A Line and the airport in 35, and the Blake St offices and breweries are a short walk.",
          },
        ],
        weight: 2,
      },
      {
        name: "Uptown",
        university: "cu-denver",
        blocks: [
          {
            zip: "80218",
            streets: [
              "E 17th Ave",
              "Humboldt St",
              "Franklin St",
              "Lafayette St",
              "E 18th Ave",
              "Marion St",
            ],
          },
        ],
        numbers: [1400, 2000],
        lat: 39.744,
        lng: -104.971,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "10 min walk to downtown",
            long: "Downtown is a 10-minute walk along 17th Ave, and the Saint Joseph and Presbyterian hospitals are 5 minutes away.",
          },
        ],
        weight: 1,
      },
      {
        name: "Golden Triangle",
        university: "cu-denver",
        blocks: [
          {
            zip: "80204",
            streets: ["W 11th Ave", "Acoma St", "Bannock St", "Cherokee St", "W 12th Ave"],
          },
        ],
        numbers: [900, 1300],
        lat: 39.734,
        lng: -104.99,
        spread: [0.003, 0.004],
        anchors: [
          {
            short: "5 min walk to CU Denver",
            long: "The Auraria campus and CU Denver are a 5-minute walk, and the Civic Center bus station is 5 minutes the other way.",
          },
        ],
        weight: 1,
      },
      {
        name: "Wash Park",
        university: "university-of-denver",
        blocks: [
          {
            zip: "80209",
            streets: [
              "S Pearl St",
              "S Washington St",
              "E Alameda Ave",
              "S Logan St",
              "E Virginia Ave",
            ],
          },
        ],
        numbers: [300, 1400],
        lat: 39.706,
        lng: -104.977,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "light rail to downtown in 15 min",
            long: "The Louisiana-Pearl light rail reaches Union Station in 15 minutes and DU in 5, and the park and the Pearl St farmers market are a 5-minute walk.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Philadelphia
  // ===========================================================================
  {
    slug: "philadelphia",
    count: 8,
    hostUniversities: ["penn", "drexel"],
    unitTypes: ["rowhouse", "apartment", "rowhouse apartment", "trinity house"],
    ac: 0.85,
    parking: 0.2,
    transit: 0.8,
    building: 0.3,
    prices: {
      shared: [550, 800],
      private: [850, 1300],
      2: [1900, 2700],
      3: [2400, 3300],
      4: [2900, 3900],
    },
    neighborhoods: [
      {
        name: "University City",
        university: "penn",
        blocks: [
          {
            zip: "19104",
            streets: [
              "Baltimore Ave",
              "S 42nd St",
              "Spruce St",
              "Pine St",
              "S 45th St",
              "Locust St",
              "Chestnut St",
            ],
          },
        ],
        numbers: [3900, 4700],
        lat: 39.953,
        lng: -75.204,
        spread: [0.004, 0.006],
        anchors: [
          {
            short: "8 min walk to Penn and Drexel",
            long: "Penn's campus is an 8-minute walk and Drexel 12, and the Market-Frankford line at 40th St reaches City Hall in 10 minutes.",
          },
          {
            short: "walk to Penn, trolley to Center City",
            long: "Penn is a 10-minute walk, the 34 trolley on Baltimore Ave reaches Center City in 15 minutes, and the Fresh Grocer on 40th is 5 minutes.",
          },
        ],
        weight: 3,
      },
      {
        name: "Rittenhouse",
        university: "penn",
        blocks: [
          {
            zip: "19103",
            streets: ["Spruce St", "Pine St", "S 20th St", "S 22nd St", "Locust St", "Delancey St"],
          },
        ],
        numbers: [1700, 2300],
        lat: 39.949,
        lng: -75.172,
        spread: [0.003, 0.005],
        anchors: [
          {
            short: "10 min walk to Center City offices",
            long: "Comcast Center and most Center City offices are a 10-minute walk, and 30th St Station is 15 minutes on foot.",
          },
        ],
        weight: 1,
      },
      {
        name: "Fishtown",
        university: "drexel",
        blocks: [
          {
            zip: "19125",
            streets: [
              "Frankford Ave",
              "E Girard Ave",
              "Belgrade St",
              "E Thompson St",
              "Memphis St",
              "E Berks St",
            ],
          },
        ],
        numbers: [1100, 2500],
        lat: 39.97,
        lng: -75.133,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "Girard El to Center City in 10 min",
            long: "The Girard stop on the Market-Frankford line reaches City Hall in 10 minutes, and the Fishtown bars and the Trader Joe's are a short walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "Graduate Hospital",
        university: "penn",
        blocks: [
          {
            zip: "19146",
            streets: [
              "South St",
              "Catharine St",
              "Christian St",
              "S 23rd St",
              "Bainbridge St",
              "Fitzwater St",
            ],
          },
        ],
        numbers: [1800, 2600],
        lat: 39.942,
        lng: -75.178,
        spread: [0.003, 0.005],
        anchors: [
          {
            short: "15 min walk to Center City and Penn",
            long: "Center City is a 15-minute walk and Penn's campus 20 across the South St bridge, and the Sprouts on South St is 5 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Cedar Park",
        university: "penn",
        blocks: [
          {
            zip: "19143",
            streets: [
              "S 47th St",
              "Larchwood Ave",
              "Osage Ave",
              "Cedar Ave",
              "Windsor Ave",
              "S 49th St",
            ],
          },
        ],
        numbers: [4500, 5200],
        lat: 39.951,
        lng: -75.216,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "trolley to Penn in 10 min",
            long: "The 34 trolley on Baltimore Ave reaches Penn in 10 minutes and City Hall in 20, and Clark Park is at the end of the block.",
          },
        ],
        weight: 1,
      },
      {
        name: "Northern Liberties",
        university: "drexel",
        blocks: [
          {
            zip: "19123",
            streets: ["N 2nd St", "N 3rd St", "Poplar St", "Fairmount Ave", "N American St"],
          },
        ],
        numbers: [700, 1100],
        lat: 39.964,
        lng: -75.142,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "Spring Garden El to Center City in 8",
            long: "The Spring Garden stop reaches City Hall in 8 minutes, and the Piazza shops are a 5-minute walk.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // San Diego
  // ===========================================================================
  {
    slug: "san-diego",
    count: 8,
    hostUniversities: ["ucsd", "sdsu"],
    unitTypes: ["apartment", "condo", "apartment", "house"],
    ac: 0.5,
    parking: 0.85,
    transit: 0.4,
    building: 0.5,
    prices: {
      shared: [700, 1000],
      private: [1100, 1600],
      2: [2800, 3700],
      3: [3600, 4600],
      4: [4300, 5500],
    },
    neighborhoods: [
      {
        name: "University City",
        university: "ucsd",
        blocks: [
          {
            zip: "92122",
            streets: [
              "Nobel Dr",
              "Lebon Dr",
              "Regents Rd",
              "Governor Dr",
              "Palmilla Dr",
              "Genesee Ave",
            ],
          },
        ],
        numbers: [3800, 8800],
        lat: 32.86,
        lng: -117.21,
        spread: [0.006, 0.007],
        anchors: [
          {
            short: "5 min walk to UCSD, bike to Qualcomm",
            long: "UCSD is a 5-minute walk from the Nobel Dr side, the Blue Line trolley at UTC reaches downtown in 40 minutes, and Qualcomm's main campus is a 10-minute bike ride.",
          },
          {
            short: "walk to UCSD and the UTC trolley",
            long: "The UCSD campus is a 10-minute walk, the UTC trolley station 8, and the Qualcomm buildings on Morehouse are a 15-minute bike ride.",
          },
        ],
        weight: 3,
      },
      {
        name: "La Jolla",
        university: "ucsd",
        blocks: [
          {
            zip: "92037",
            streets: [
              "La Jolla Blvd",
              "Pearl St",
              "Draper Ave",
              "Eads Ave",
              "Fay Ave",
              "Torrey Pines Rd",
            ],
          },
        ],
        numbers: [600, 7800],
        lat: 32.845,
        lng: -117.273,
        spread: [0.006, 0.006],
        anchors: [
          {
            short: "10 min drive to UCSD and Qualcomm",
            long: "UCSD is a 10-minute drive or 20 minutes on the 30 bus, the Qualcomm campus is 15 minutes, and the cove is a 10-minute walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "Pacific Beach",
        university: "ucsd",
        blocks: [
          {
            zip: "92109",
            streets: [
              "Garnet Ave",
              "Cass St",
              "Grand Ave",
              "Hornblend St",
              "Lamont St",
              "Fanuel St",
            ],
          },
        ],
        numbers: [800, 4800],
        lat: 32.799,
        lng: -117.247,
        spread: [0.006, 0.006],
        anchors: [
          {
            short: "20 min bus to UCSD, beach at the end",
            long: "The beach is a 5-minute walk, UCSD is 20 minutes on the 30 bus, and downtown is 15 minutes by car.",
          },
        ],
        weight: 1,
      },
      {
        name: "North Park",
        university: "sdsu",
        blocks: [
          {
            zip: "92104",
            streets: ["30th St", "Ohio St", "Utah St", "Grim Ave", "Kansas St", "Howard Ave"],
          },
        ],
        numbers: [2800, 4600],
        lat: 32.747,
        lng: -117.129,
        spread: [0.006, 0.006],
        anchors: [
          {
            short: "15 min drive to downtown or UCSD",
            long: "Downtown is 15 minutes on the 2 bus or 10 by car, UCSD about 20 by car, and 30th St's cafes and the Sprouts are a short walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "Hillcrest",
        university: "ucsd",
        blocks: [
          {
            zip: "92103",
            streets: ["Robinson Ave", "5th Ave", "Richmond St", "4th Ave", "Cleveland Ave"],
          },
        ],
        numbers: [3500, 4300],
        lat: 32.748,
        lng: -117.16,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "10 min walk to the UCSD Hillcrest hospital",
            long: "The UCSD Hillcrest hospital is a 10-minute walk, Scripps Mercy 5, and downtown is 10 minutes on the 3 bus.",
          },
        ],
        weight: 1,
      },
      {
        name: "Clairemont",
        university: "ucsd",
        blocks: [
          {
            zip: "92117",
            streets: [
              "Clairemont Mesa Blvd",
              "Mt Abernathy Ave",
              "Balboa Ave",
              "Cowley Way",
              "Moraga Ave",
            ],
          },
        ],
        numbers: [3000, 5800],
        lat: 32.822,
        lng: -117.195,
        spread: [0.006, 0.006],
        anchors: [
          {
            short: "10 min drive to UCSD",
            long: "UCSD and the Sorrento Valley biotech offices are a 10 to 15-minute drive, and the Balboa Ave trolley station reaches downtown in 25 minutes.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Dallas
  // ===========================================================================
  {
    slug: "dallas",
    count: 7,
    hostUniversities: ["smu", "ut-dallas"],
    unitTypes: ["apartment", "apartment", "townhouse", "duplex"],
    ac: 0.99,
    parking: 0.9,
    transit: 0.35,
    building: 0.6,
    prices: {
      shared: [550, 800],
      private: [850, 1300],
      2: [2000, 2800],
      3: [2500, 3400],
      4: [3000, 4000],
    },
    neighborhoods: [
      {
        name: "Uptown",
        university: "smu",
        blocks: [
          { zip: "75204", streets: ["McKinney Ave", "Cole Ave", "Thomas Ave", "Hall St"] },
          { zip: "75201", streets: ["Routh St", "Fairmount St", "Cedar Springs Rd"] },
        ],
        numbers: [2400, 4200],
        lat: 32.801,
        lng: -96.803,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "5 min walk to Uptown offices",
            long: "Most Uptown offices and the McKinney Ave trolley are a 5-minute walk, and downtown's Arts District is 15 minutes on foot.",
          },
        ],
        weight: 2,
      },
      {
        name: "Deep Ellum",
        university: "smu",
        blocks: [
          {
            zip: "75226",
            streets: ["Elm St", "Main St", "Commerce St", "Malcolm X Blvd", "Crowdus St"],
          },
        ],
        numbers: [2500, 3400],
        lat: 32.784,
        lng: -96.782,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "DART to downtown in 5 min",
            long: "Deep Ellum station reaches downtown in 5 minutes, and the Elm St music venues and Pecan Lodge are around the corner.",
          },
        ],
        weight: 1,
      },
      {
        name: "Lower Greenville",
        university: "smu",
        blocks: [
          {
            zip: "75206",
            streets: [
              "Greenville Ave",
              "Belmont Ave",
              "Richmond Ave",
              "Vickery Blvd",
              "Matilda St",
            ],
          },
        ],
        numbers: [1800, 5700],
        lat: 32.815,
        lng: -96.77,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "15 min drive to downtown or SMU",
            long: "SMU is a 10-minute drive or 20 on the 1 bus, downtown is 15 minutes, and the Trader Joe's on Greenville is a 5-minute walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "University Park",
        university: "smu",
        blocks: [
          {
            zip: "75205",
            streets: [
              "Hillcrest Ave",
              "Daniel Ave",
              "Dublin St",
              "McFarlin Blvd",
              "Airline Rd",
              "Rosedale Ave",
            ],
          },
        ],
        numbers: [3000, 6800],
        lat: 32.845,
        lng: -96.784,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "5 min walk to SMU",
            long: "SMU's campus is a 5-minute walk, and the DART Mockingbird station reaches downtown in 15 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "Oak Lawn",
        university: "smu",
        blocks: [
          {
            zip: "75219",
            streets: ["Oak Lawn Ave", "Throckmorton St", "Reagan St", "Dickason Ave", "Knight St"],
          },
        ],
        numbers: [3300, 4400],
        lat: 32.813,
        lng: -96.813,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "10 min drive to downtown",
            long: "The Oak Lawn and downtown offices are a 10-minute drive, and the 29 bus on Oak Lawn gets to downtown in 20 minutes.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Houston
  // ===========================================================================
  {
    slug: "houston",
    count: 7,
    hostUniversities: ["rice", "university-of-houston"],
    unitTypes: ["apartment", "apartment", "townhouse", "bungalow"],
    ac: 1,
    parking: 0.9,
    transit: 0.35,
    building: 0.55,
    prices: {
      shared: [500, 750],
      private: [800, 1200],
      2: [1700, 2400],
      3: [2200, 3000],
      4: [2600, 3500],
    },
    neighborhoods: [
      {
        name: "Montrose",
        university: "rice",
        blocks: [
          {
            zip: "77006",
            streets: [
              "Westheimer Rd",
              "Taft St",
              "Hawthorne St",
              "Yupon St",
              "W Alabama St",
              "Fairview St",
            ],
          },
        ],
        numbers: [1200, 2200],
        lat: 29.744,
        lng: -95.395,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "10 min drive to downtown or the Med Center",
            long: "Downtown and the Texas Medical Center are both a 10-minute drive or 25 on the 25 bus, and the Whole Foods on Westheimer is a 5-minute walk.",
          },
        ],
        weight: 2,
      },
      {
        name: "Rice Village",
        university: "rice",
        blocks: [
          {
            zip: "77005",
            streets: [
              "Morningside Dr",
              "University Blvd",
              "Bolsover St",
              "Dunstan Rd",
              "Tangley St",
              "Kelvin Dr",
            ],
          },
        ],
        numbers: [2300, 2700],
        lat: 29.717,
        lng: -95.415,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "5 min walk to Rice",
            long: "Rice's campus is a 5-minute walk across University Blvd, and the Texas Medical Center is a 10-minute bike ride.",
          },
        ],
        weight: 2,
      },
      {
        name: "Midtown",
        university: "university-of-houston",
        blocks: [
          {
            zip: "77004",
            streets: ["Fannin St", "Holman St", "Elgin St", "McGowen St", "Baldwin St"],
          },
        ],
        numbers: [2200, 3400],
        lat: 29.737,
        lng: -95.379,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "Red Line to downtown in 5 min",
            long: "The Red Line at McGowen reaches downtown in 5 minutes and the Med Center in 10, and the Randalls on Elgin is a short walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "Museum District",
        university: "rice",
        blocks: [
          {
            zip: "77004",
            streets: ["Binz St", "Oakdale St", "Prospect St", "Caroline St", "Calumet St"],
          },
        ],
        numbers: [1200, 1900],
        lat: 29.725,
        lng: -95.384,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "15 min walk to the Med Center",
            long: "The Texas Medical Center is a 15-minute walk or one Red Line stop, and Hermann Park is at the end of the block.",
          },
        ],
        weight: 1,
      },
      {
        name: "Heights",
        university: "university-of-houston",
        blocks: [
          {
            zip: "77008",
            streets: [
              "Yale St",
              "Heights Blvd",
              "W 11th St",
              "Harvard St",
              "Oxford St",
              "W 19th St",
            ],
          },
        ],
        numbers: [500, 2000],
        lat: 29.796,
        lng: -95.399,
        spread: [0.006, 0.005],
        anchors: [
          {
            short: "15 min drive to downtown",
            long: "Downtown is a 15-minute drive down I-10 or 25 on the 56 bus, and the Heights hike-and-bike trail is two blocks away.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Pittsburgh
  // ===========================================================================
  {
    slug: "pittsburgh",
    count: 8,
    hostUniversities: ["cmu", "pitt"],
    unitTypes: ["house", "apartment", "rowhouse", "apartment"],
    ac: 0.65,
    parking: 0.55,
    transit: 0.6,
    building: 0.25,
    prices: {
      shared: [450, 650],
      private: [700, 1100],
      2: [1500, 2200],
      3: [1900, 2700],
      4: [2300, 3100],
    },
    neighborhoods: [
      {
        name: "Oakland",
        university: "pitt",
        blocks: [
          {
            zip: "15213",
            streets: [
              "Atwood St",
              "Meyran Ave",
              "Oakland Ave",
              "Bates St",
              "Semple St",
              "Dawson St",
              "Ward St",
              "S Bouquet St",
            ],
          },
        ],
        numbers: [200, 500],
        lat: 40.439,
        lng: -79.956,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "6 min walk to CMU and Pitt",
            long: "CMU's campus is a 6-minute walk and Pitt's Cathedral of Learning 5, and the 61 and 71 buses reach downtown in 20 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "Shadyside",
        university: "cmu",
        blocks: [
          {
            zip: "15232",
            streets: [
              "Walnut St",
              "Ellsworth Ave",
              "S Aiken Ave",
              "Howe St",
              "Kentucky Ave",
              "Maryland Ave",
              "College St",
            ],
          },
        ],
        numbers: [5000, 5900],
        lat: 40.453,
        lng: -79.935,
        spread: [0.004, 0.006],
        anchors: [
          {
            short: "15 min walk to CMU",
            long: "CMU is a 15-minute walk, the Google and Duolingo offices in East Liberty are 10 minutes on foot, and the Giant Eagle Market District is 5.",
          },
        ],
        weight: 2,
      },
      {
        name: "Squirrel Hill",
        university: "cmu",
        blocks: [
          {
            zip: "15217",
            streets: [
              "Murray Ave",
              "Shady Ave",
              "Beacon St",
              "Phillips Ave",
              "Hobart St",
              "Darlington Rd",
            ],
          },
        ],
        numbers: [1800, 6400],
        lat: 40.434,
        lng: -79.923,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "10 min bus to CMU",
            long: "The 61 buses reach CMU in 10 minutes and downtown in 30, and Murray Ave's restaurants and the Giant Eagle are a short walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "East Liberty",
        university: "cmu",
        blocks: [
          {
            zip: "15206",
            streets: [
              "Penn Ave",
              "S Highland Ave",
              "Centre Ave",
              "Baum Blvd",
              "N Beatty St",
              "Broad St",
            ],
          },
        ],
        numbers: [5800, 6600],
        lat: 40.461,
        lng: -79.924,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "walk to Google and Duolingo",
            long: "Google's Bakery Square office and Duolingo are a 5 to 10-minute walk, and the busway reaches downtown in 15 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Bloomfield",
        university: "pitt",
        blocks: [
          {
            zip: "15224",
            streets: ["Liberty Ave", "Cedarville St", "Taylor St", "Friendship Ave", "Edmond St"],
          },
        ],
        numbers: [4300, 5000],
        lat: 40.462,
        lng: -79.948,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "10 min bus to Oakland",
            long: "The 54 bus reaches Oakland in 10 minutes and CMU is a 20-minute walk, and Liberty Ave's groceries and cafes are around the corner.",
          },
        ],
        weight: 1,
      },
      {
        name: "Lawrenceville",
        university: "cmu",
        blocks: [
          { zip: "15201", streets: ["Butler St", "44th St", "Hatfield St", "Fisk St", "42nd St"] },
        ],
        numbers: [100, 5200],
        lat: 40.468,
        lng: -79.964,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "walk to Robotics Row",
            long: "The Robotics Row offices along the river are a 10-minute walk, and the 93 bus reaches Oakland in 15 minutes.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Minneapolis
  // ===========================================================================
  {
    slug: "minneapolis",
    count: 7,
    hostUniversities: ["umn"],
    unitTypes: ["apartment", "house", "duplex", "apartment"],
    ac: 0.8,
    parking: 0.6,
    transit: 0.6,
    building: 0.35,
    prices: {
      shared: [500, 750],
      private: [750, 1150],
      2: [1600, 2300],
      3: [2100, 2900],
      4: [2500, 3400],
    },
    neighborhoods: [
      {
        name: "Dinkytown",
        university: "umn",
        blocks: [
          {
            zip: "55414",
            streets: [
              "4th St SE",
              "14th Ave SE",
              "University Ave SE",
              "15th Ave SE",
              "5th St SE",
              "8th St SE",
            ],
          },
        ],
        numbers: [400, 1300],
        lat: 44.98,
        lng: -93.236,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "5 min walk to the U of M",
            long: "The East Bank campus is a 5-minute walk, and the Green Line at Stadium Village reaches downtown in 15 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "Marcy-Holmes",
        university: "umn",
        blocks: [
          {
            zip: "55414",
            streets: ["6th Ave SE", "2nd St SE", "5th Ave SE", "7th St SE", "9th Ave SE"],
          },
        ],
        numbers: [200, 900],
        lat: 44.987,
        lng: -93.25,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "walk to campus, bike to downtown",
            long: "The U's East Bank is a 10-minute walk, and downtown is 15 minutes by bike across the Stone Arch Bridge.",
          },
        ],
        weight: 1,
      },
      {
        name: "Uptown",
        university: "umn",
        blocks: [
          {
            zip: "55408",
            streets: [
              "Girard Ave S",
              "Bryant Ave S",
              "W 31st St",
              "Lagoon Ave",
              "Fremont Ave S",
              "W Lake St",
            ],
          },
        ],
        numbers: [2700, 3400],
        lat: 44.949,
        lng: -93.296,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "20 min bus to downtown",
            long: "The 6 and 17 buses reach the downtown offices in 20 minutes, and Bde Maka Ska is a 5-minute walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "North Loop",
        university: "umn",
        blocks: [
          {
            zip: "55401",
            streets: ["N Washington Ave", "N 3rd St", "N 2nd St", "N 5th Ave", "N 1st St"],
          },
        ],
        numbers: [200, 800],
        lat: 44.987,
        lng: -93.277,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "10 min walk to downtown offices",
            long: "Target's headquarters and most downtown offices are a 10-minute walk, and Target Field station has the Blue and Green lines.",
          },
        ],
        weight: 1,
      },
      {
        name: "Whittier",
        university: "umn",
        blocks: [
          {
            zip: "55404",
            streets: [
              "Pleasant Ave S",
              "W 26th St",
              "Blaisdell Ave S",
              "Nicollet Ave S",
              "W 24th St",
            ],
          },
        ],
        numbers: [2200, 2800],
        lat: 44.956,
        lng: -93.28,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "15 min bus to downtown on Nicollet",
            long: "The 18 bus on Nicollet reaches downtown in 15 minutes, and the Minneapolis Institute of Art is a 5-minute walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "Prospect Park",
        university: "umn",
        blocks: [
          {
            zip: "55414",
            streets: ["Orlin Ave SE", "Bedford St SE", "Malcolm Ave SE", "Clarence Ave SE"],
          },
        ],
        numbers: [50, 300],
        lat: 44.97,
        lng: -93.216,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "Green Line, 10 min to campus",
            long: "Prospect Park station reaches the East Bank in 5 minutes and downtown St Paul in 25, and Surly's taproom is a 10-minute walk.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Phoenix
  // ===========================================================================
  {
    slug: "phoenix",
    count: 6,
    hostUniversities: ["asu"],
    unitTypes: ["apartment", "apartment", "condo", "house"],
    ac: 1,
    parking: 0.95,
    transit: 0.45,
    building: 0.6,
    prices: {
      shared: [500, 700],
      private: [750, 1150],
      2: [1600, 2300],
      3: [2100, 2900],
      4: [2500, 3400],
    },
    neighborhoods: [
      {
        name: "Tempe",
        university: "asu",
        blocks: [
          {
            zip: "85281",
            streets: [
              "E Apache Blvd",
              "S Mill Ave",
              "E University Dr",
              "S Rural Rd",
              "E Lemon St",
              "S Forest Ave",
              "E 8th St",
            ],
          },
        ],
        numbers: [500, 1500],
        lat: 33.421,
        lng: -111.934,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "5 min walk to ASU",
            long: "ASU's Tempe campus is a 5-minute walk, the light rail on Apache reaches downtown Phoenix in 30 minutes, and the Intel and State Farm shuttles stop on Rural Rd.",
          },
          {
            short: "walk to ASU, light rail downtown",
            long: "The Tempe campus and the Mill Ave bars are a 5 to 10-minute walk, and the light rail at University Dr reaches downtown Phoenix in 30 minutes.",
          },
        ],
        weight: 3,
      },
      {
        name: "Roosevelt Row",
        university: "asu",
        blocks: [
          {
            zip: "85004",
            streets: [
              "E Roosevelt St",
              "N 4th St",
              "N 5th St",
              "E Garfield St",
              "E Portland St",
              "N 6th St",
            ],
          },
        ],
        numbers: [300, 1100],
        lat: 33.458,
        lng: -112.071,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "walk to the ASU downtown campus",
            long: "ASU's downtown campus and most downtown offices are a 10-minute walk, and the light rail at Roosevelt reaches Tempe in 30 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Midtown",
        university: "asu",
        blocks: [
          { zip: "85012", streets: ["N Central Ave", "E Osborn Rd", "E Catalina Dr"] },
          { zip: "85013", streets: ["N 3rd Ave", "W Thomas Rd", "W Virginia Ave"] },
        ],
        numbers: [2000, 4200],
        lat: 33.491,
        lng: -112.072,
        spread: [0.005, 0.004],
        anchors: [
          {
            short: "light rail to downtown in 10 min",
            long: "The Central Ave light rail reaches downtown in 10 minutes and ASU Tempe in 35, and the Banner hospital and most Midtown offices are a short walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "Coronado",
        university: "asu",
        blocks: [
          {
            zip: "85006",
            streets: ["N 10th St", "E Palm Ln", "N 12th St", "E Coronado Rd", "N 9th St"],
          },
        ],
        numbers: [1000, 2400],
        lat: 33.465,
        lng: -112.058,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "10 min bike to downtown",
            long: "Downtown is a 10-minute bike ride, and the Roosevelt Row galleries are 15 minutes on foot.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Portland
  // ===========================================================================
  {
    slug: "portland",
    count: 6,
    hostUniversities: ["portland-state"],
    unitTypes: ["apartment", "house", "flat", "apartment"],
    ac: 0.4,
    parking: 0.5,
    transit: 0.7,
    building: 0.35,
    prices: {
      shared: [550, 800],
      private: [850, 1250],
      2: [1800, 2500],
      3: [2300, 3100],
      4: [2700, 3600],
    },
    neighborhoods: [
      {
        name: "Pearl District",
        university: "portland-state",
        blocks: [
          {
            zip: "97209",
            streets: [
              "NW Lovejoy St",
              "NW 11th Ave",
              "NW Marshall St",
              "NW 13th Ave",
              "NW Johnson St",
              "NW Northrup St",
            ],
          },
        ],
        numbers: [900, 1500],
        lat: 45.528,
        lng: -122.683,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "streetcar to PSU in 10 min",
            long: "The Portland Streetcar reaches PSU in 10 minutes and the South Waterfront in 20, and the Pearl's Whole Foods and Powell's are a 5-minute walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "Nob Hill",
        university: "portland-state",
        blocks: [
          {
            zip: "97210",
            streets: [
              "NW 23rd Ave",
              "NW Glisan St",
              "NW Thurman St",
              "NW 21st Ave",
              "NW Kearney St",
              "NW Pettygrove St",
            ],
          },
        ],
        numbers: [600, 2500],
        lat: 45.53,
        lng: -122.698,
        spread: [0.005, 0.004],
        anchors: [
          {
            short: "20 min walk to downtown",
            long: "Downtown is a 20-minute walk or 10 on the 15 bus, the Nike shuttle picks up on 23rd, and the Forest Park trails start at the top of the hill.",
          },
        ],
        weight: 1,
      },
      {
        name: "Buckman",
        university: "portland-state",
        blocks: [
          {
            zip: "97214",
            streets: [
              "SE Hawthorne Blvd",
              "SE Ankeny St",
              "SE 20th Ave",
              "SE Salmon St",
              "SE 12th Ave",
              "SE Taylor St",
              "SE Belmont St",
            ],
          },
        ],
        numbers: [800, 2800],
        lat: 45.515,
        lng: -122.647,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "15 min bike across the river to downtown",
            long: "Downtown is a 15-minute bike ride across the Hawthorne Bridge, the 14 bus takes 15 minutes to PSU, and the Fred Meyer on Hawthorne is a 5-minute walk.",
          },
        ],
        weight: 2,
      },
      {
        name: "Downtown",
        university: "portland-state",
        blocks: [
          {
            zip: "97201",
            streets: [
              "SW Park Ave",
              "SW 10th Ave",
              "SW Montgomery St",
              "SW Harrison St",
              "SW 6th Ave",
              "SW Mill St",
            ],
          },
        ],
        numbers: [1500, 2100],
        lat: 45.512,
        lng: -122.684,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "3 min walk to PSU",
            long: "PSU is a 3-minute walk, and the MAX and streetcar put the Intel shuttle, the OHSU South Waterfront campus, and the Lloyd District within 20 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Boise",
        university: "portland-state",
        blocks: [
          {
            zip: "97227",
            streets: [
              "N Mississippi Ave",
              "N Shaver St",
              "N Michigan Ave",
              "N Failing St",
              "N Albina Ave",
            ],
          },
        ],
        numbers: [3500, 4400],
        lat: 45.551,
        lng: -122.675,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "Yellow Line to downtown in 12 min",
            long: "The MAX Yellow Line at Albina/Mississippi reaches downtown in 12 minutes, and the New Seasons and the Mississippi Ave restaurants are a 5-minute walk.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Salt Lake City
  // ===========================================================================
  {
    slug: "salt-lake-city",
    count: 6,
    hostUniversities: ["university-of-utah"],
    unitTypes: ["apartment", "house", "duplex", "apartment"],
    ac: 0.85,
    parking: 0.8,
    transit: 0.6,
    building: 0.3,
    prices: {
      shared: [500, 700],
      private: [750, 1100],
      2: [1500, 2200],
      3: [2000, 2700],
      4: [2400, 3200],
    },
    neighborhoods: [
      {
        name: "East Central",
        university: "university-of-utah",
        blocks: [
          {
            zip: "84102",
            streets: ["E 500 S", "S 1000 E", "E 300 S", "S 1200 E", "E 600 S", "S 800 E"],
          },
        ],
        numbers: [300, 1300],
        lat: 40.762,
        lng: -111.86,
        spread: [0.004, 0.006],
        anchors: [
          {
            short: "10 min walk to the U, TRAX on 400 S",
            long: "The University of Utah campus is a 10-minute walk, and TRAX on 400 S reaches downtown in 10 minutes; the Trader Joe's on 400 S is 5 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "Downtown",
        university: "university-of-utah",
        blocks: [
          { zip: "84111", streets: ["S 200 E", "E 300 S", "E 400 S", "S State St", "E 100 S"] },
          { zip: "84101", streets: ["S West Temple", "W 200 S"] },
        ],
        numbers: [100, 500],
        lat: 40.762,
        lng: -111.889,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "walk to downtown offices and TRAX",
            long: "Most downtown offices and the City Creek Harmons are a 10-minute walk, and TRAX at Gallivan Plaza reaches the University in 15 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "The Avenues",
        university: "university-of-utah",
        blocks: [
          {
            zip: "84103",
            streets: ["E St", "2nd Ave", "4th Ave", "I St", "6th Ave", "K St", "3rd Ave"],
          },
        ],
        numbers: [100, 900],
        lat: 40.773,
        lng: -111.875,
        spread: [0.004, 0.006],
        anchors: [
          {
            short: "12 min walk to downtown, bus to the U",
            long: "Downtown is a 12-minute walk downhill, and the 3 bus on 3rd Ave reaches the University of Utah in 15 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Sugar House",
        university: "university-of-utah",
        blocks: [
          { zip: "84105", streets: ["S 1100 E", "S 900 E", "E 1700 S", "S 1300 E"] },
          { zip: "84106", streets: ["E 2100 S", "Highland Dr"] },
        ],
        numbers: [900, 2200],
        lat: 40.725,
        lng: -111.86,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "S-Line to TRAX, 25 min to downtown",
            long: "The S-Line streetcar connects to TRAX at Central Pointe for a 25-minute ride downtown, and the Sugar House Whole Foods and the park are a 5-minute walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "9th and 9th",
        university: "university-of-utah",
        blocks: [
          { zip: "84105", streets: ["E 900 S", "S 800 E", "E 800 S", "Lincoln St", "S 1000 E"] },
        ],
        numbers: [700, 1100],
        lat: 40.75,
        lng: -111.865,
        spread: [0.003, 0.004],
        anchors: [
          {
            short: "15 min bike to downtown or the U",
            long: "Downtown and the University are both a 15-minute bike ride on the 900 S bike lane, and the 9th and 9th cafes and Liberty Park are a 5-minute walk.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Raleigh-Durham (Durham and Chapel Hill)
  // ===========================================================================
  {
    slug: "raleigh-durham",
    count: 7,
    hostUniversities: ["duke", "unc"],
    unitTypes: ["house", "apartment", "duplex", "apartment"],
    ac: 0.98,
    parking: 0.9,
    transit: 0.35,
    building: 0.3,
    prices: {
      shared: [500, 700],
      private: [750, 1150],
      2: [1600, 2300],
      3: [2100, 2800],
      4: [2500, 3300],
    },
    neighborhoods: [
      {
        name: "Ninth Street",
        university: "duke",
        blocks: [
          {
            zip: "27705",
            streets: [
              "Iredell St",
              "Englewood Ave",
              "Green St",
              "Perry St",
              "Hale St",
              "W Knox St",
            ],
          },
        ],
        numbers: [700, 2000],
        lat: 36.008,
        lng: -78.923,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "5 min walk to Duke East Campus",
            long: "Duke's East Campus is a 5-minute walk and West Campus 10 minutes on the Duke bus, and the Harris Teeter on Hillsborough Rd is 5 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "Downtown Durham",
        university: "duke",
        blocks: [
          {
            zip: "27701",
            streets: [
              "W Main St",
              "Foster St",
              "Rigsbee Ave",
              "W Chapel Hill St",
              "Corcoran St",
              "Morgan St",
            ],
          },
        ],
        numbers: [100, 800],
        lat: 35.996,
        lng: -78.901,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "walk to American Tobacco Campus",
            long: "The American Tobacco Campus and the downtown startups are a 10-minute walk, and the Durham Station bus hub reaches Duke in 10 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Trinity Park",
        university: "duke",
        blocks: [
          {
            zip: "27701",
            streets: [
              "Watts St",
              "W Trinity Ave",
              "Gloria Ave",
              "Urban Ave",
              "N Duke St",
              "Dacian Ave",
              "Minerva Ave",
            ],
          },
        ],
        numbers: [800, 1500],
        lat: 36.004,
        lng: -78.91,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "10 min walk to Duke East Campus",
            long: "Duke's East Campus is a 10-minute walk across Buchanan Blvd, and downtown Durham is 15 minutes the other way.",
          },
        ],
        weight: 1,
      },
      {
        name: "Chapel Hill",
        university: "unc",
        blocks: [
          {
            zip: "27516",
            streets: [
              "W Rosemary St",
              "N Columbia St",
              "Church St",
              "W Cameron Ave",
              "Pritchard Ave",
              "McCauley St",
            ],
          },
        ],
        numbers: [100, 600],
        lat: 35.913,
        lng: -79.057,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "5 min walk to UNC",
            long: "UNC's campus is a 5-minute walk down Columbia St, and the Franklin St shops and the free Chapel Hill buses are at the corner.",
          },
        ],
        weight: 2,
      },
      {
        name: "Duke Medical",
        university: "duke",
        blocks: [
          {
            zip: "27705",
            streets: ["Erwin Rd", "Anderson St", "Hillsborough Rd", "Alexander Ave", "Swift Ave"],
          },
        ],
        numbers: [1000, 2800],
        lat: 36.004,
        lng: -78.933,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "walk to Duke Hospital and West Campus",
            long: "Duke Hospital and West Campus are a 10-minute walk, and the 400 bus on Erwin reaches the Research Triangle Park offices in 25 minutes.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Nashville
  // ===========================================================================
  {
    slug: "nashville",
    count: 6,
    hostUniversities: ["vanderbilt"],
    unitTypes: ["apartment", "apartment", "house", "townhouse"],
    ac: 0.98,
    parking: 0.8,
    transit: 0.3,
    building: 0.5,
    prices: {
      shared: [600, 850],
      private: [900, 1350],
      2: [2000, 2800],
      3: [2600, 3500],
      4: [3100, 4100],
    },
    neighborhoods: [
      {
        name: "Midtown",
        university: "vanderbilt",
        blocks: [
          {
            zip: "37203",
            streets: [
              "20th Ave S",
              "Grand Ave",
              "Hayes St",
              "Division St",
              "18th Ave S",
              "Patterson St",
            ],
          },
        ],
        numbers: [1500, 2100],
        lat: 36.149,
        lng: -86.797,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "5 min walk to Vanderbilt",
            long: "Vanderbilt's campus and the medical center are a 5-minute walk, and the HCA headquarters on Broadway is 10 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "Hillsboro Village",
        university: "vanderbilt",
        blocks: [
          {
            zip: "37212",
            streets: ["Belcourt Ave", "Blakemore Ave", "Acklen Ave", "24th Ave S", "Capers Ave"],
          },
        ],
        numbers: [1700, 2400],
        lat: 36.136,
        lng: -86.8,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "8 min walk to Vanderbilt",
            long: "Vanderbilt is an 8-minute walk and Belmont 10, and the Belcourt Theatre and the Hillsboro Village cafes are at the corner.",
          },
        ],
        weight: 1,
      },
      {
        name: "The Gulch",
        university: "vanderbilt",
        blocks: [
          {
            zip: "37203",
            streets: ["11th Ave S", "12th Ave S", "Pine St", "McGavock St", "Laurel St"],
          },
        ],
        numbers: [400, 1200],
        lat: 36.152,
        lng: -86.784,
        spread: [0.003, 0.004],
        anchors: [
          {
            short: "10 min walk to downtown offices",
            long: "The Gulch and downtown offices are a 10-minute walk, and the Asurion and Amazon buildings at Nashville Yards are 12 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "East Nashville",
        university: "vanderbilt",
        blocks: [
          {
            zip: "37206",
            streets: [
              "Eastland Ave",
              "Woodland St",
              "S 11th St",
              "Fatherland St",
              "Holly St",
              "Russell St",
            ],
          },
        ],
        numbers: [900, 1800],
        lat: 36.18,
        lng: -86.75,
        spread: [0.006, 0.006],
        anchors: [
          {
            short: "15 min bus to downtown",
            long: "The 4 bus on Shelby Ave reaches downtown in 15 minutes, and Five Points' cafes and the Turnip Truck grocery are a 5-minute walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "12 South",
        university: "vanderbilt",
        blocks: [
          {
            zip: "37204",
            streets: ["Paris Ave", "Kirkwood Ave", "Halcyon Ave", "Linden Ave", "Elliott Ave"],
          },
        ],
        numbers: [2200, 3000],
        lat: 36.124,
        lng: -86.79,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "15 min bike to Vanderbilt",
            long: "Vanderbilt is a 15-minute bike ride and downtown 20, and Sevier Park and the 12 South restaurants are a 3-minute walk.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Miami
  // ===========================================================================
  {
    slug: "miami",
    count: 6,
    hostUniversities: ["university-of-miami"],
    unitTypes: ["apartment", "condo", "apartment", "house"],
    ac: 1,
    parking: 0.75,
    transit: 0.4,
    building: 0.7,
    prices: {
      shared: [800, 1100],
      private: [1200, 1700],
      2: [2900, 3900],
      3: [3700, 4800],
      4: [4400, 5600],
    },
    neighborhoods: [
      {
        name: "Brickell",
        university: "university-of-miami",
        blocks: [
          { zip: "33131", streets: ["Brickell Ave", "Brickell Bay Dr", "SE 6th St"] },
          { zip: "33130", streets: ["SW 8th St", "SW 1st Ave", "SW 10th St", "S Miami Ave"] },
        ],
        numbers: [100, 1500],
        lat: 25.762,
        lng: -80.193,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "walk to Brickell offices, Metromover",
            long: "Most Brickell banks and the Citadel office tower are a 10-minute walk, and the Metromover reaches downtown in 5 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "Coral Gables",
        university: "university-of-miami",
        blocks: [
          {
            zip: "33134",
            streets: [
              "Alhambra Cir",
              "Giralda Ave",
              "Minorca Ave",
              "Valencia Ave",
              "Salzedo St",
              "Sevilla Ave",
            ],
          },
          { zip: "33146", streets: ["Ponce de Leon Blvd", "Red Rd", "Maynada St", "Riviera Dr"] },
        ],
        numbers: [100, 1500],
        lat: 25.738,
        lng: -80.265,
        spread: [0.01, 0.006],
        anchors: [
          {
            short: "10 min to UM on the trolley",
            long: "The University of Miami is 10 minutes on the Coral Gables trolley or a 15-minute bike ride, and the Miracle Mile restaurants are a 5-minute walk.",
          },
          {
            short: "5 min walk to the UM campus",
            long: "The UM campus is a 5-minute walk across Ponce de Leon Blvd, and the University Metrorail station reaches Brickell in 15 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "Wynwood",
        university: "university-of-miami",
        blocks: [
          { zip: "33127", streets: ["NW 2nd Ave", "NW 26th St", "NW 24th St"] },
          { zip: "33137", streets: ["NE 29th St", "NE 2nd Ave", "Biscayne Blvd"] },
        ],
        numbers: [100, 3000],
        lat: 25.8,
        lng: -80.196,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "15 min bus to Brickell offices",
            long: "Brickell is 15 minutes on the 3 bus down Biscayne and downtown 10, and the Wynwood art walk and the Publix on Biscayne are a short walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "Coconut Grove",
        university: "university-of-miami",
        blocks: [
          {
            zip: "33133",
            streets: [
              "Grand Ave",
              "Mary St",
              "Tigertail Ave",
              "Virginia St",
              "Oak Ave",
              "SW 27th Ave",
            ],
          },
        ],
        numbers: [2700, 3700],
        lat: 25.729,
        lng: -80.241,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "Metrorail to Brickell in 10 min",
            long: "The Coconut Grove Metrorail station reaches Brickell in 10 minutes and UM in 5, and the Grove's waterfront and CocoWalk are a 10-minute walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "Little Havana",
        university: "university-of-miami",
        blocks: [
          {
            zip: "33135",
            streets: ["SW 6th St", "SW 9th St", "SW 17th Ave", "SW 12th Ave", "SW 10th St"],
          },
        ],
        numbers: [500, 2200],
        lat: 25.766,
        lng: -80.222,
        spread: [0.004, 0.006],
        anchors: [
          {
            short: "15 min bus to Brickell",
            long: "Brickell is 15 minutes on the 8 bus along Calle Ocho and downtown 20, and the Sedano's and Domino Park are a 5-minute walk.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Baltimore
  // ===========================================================================
  {
    slug: "baltimore",
    count: 6,
    hostUniversities: ["johns-hopkins"],
    unitTypes: ["rowhouse", "apartment", "rowhouse apartment", "apartment"],
    ac: 0.85,
    parking: 0.35,
    transit: 0.55,
    building: 0.3,
    prices: {
      shared: [450, 650],
      private: [700, 1050],
      2: [1500, 2100],
      3: [1900, 2600],
      4: [2200, 3000],
    },
    neighborhoods: [
      {
        name: "Charles Village",
        university: "johns-hopkins",
        blocks: [
          {
            zip: "21218",
            streets: [
              "St Paul St",
              "N Charles St",
              "E 31st St",
              "Guilford Ave",
              "E 33rd St",
              "N Calvert St",
              "Abell Ave",
            ],
          },
        ],
        numbers: [2700, 3400],
        lat: 39.321,
        lng: -76.615,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "5 min walk to JHU Homewood",
            long: "JHU's Homewood campus is a 5-minute walk, and the JHMI shuttle on St Paul reaches the medical campus in 20 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "Mount Vernon",
        university: "johns-hopkins",
        blocks: [
          { zip: "21201", streets: ["N Charles St", "Cathedral St", "W Madison St", "Park Ave"] },
          { zip: "21202", streets: ["St Paul St", "E Read St", "N Calvert St", "E Chase St"] },
        ],
        numbers: [600, 1200],
        lat: 39.299,
        lng: -76.615,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "walk to Penn Station and downtown",
            long: "Penn Station is a 10-minute walk, with MARC trains to Washington DC in an hour, and the downtown offices and the Inner Harbor are 15 minutes on foot.",
          },
        ],
        weight: 1,
      },
      {
        name: "Hampden",
        university: "johns-hopkins",
        blocks: [
          {
            zip: "21211",
            streets: [
              "W 36th St",
              "Chestnut Ave",
              "Hickory Ave",
              "Roland Ave",
              "Keswick Rd",
              "Elm Ave",
            ],
          },
        ],
        numbers: [800, 3800],
        lat: 39.331,
        lng: -76.635,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "12 min walk to JHU Homewood",
            long: "JHU Homewood is a 12-minute walk, and the Avenue's shops and the Giant on 41st are 5 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Fells Point",
        university: "johns-hopkins",
        blocks: [
          {
            zip: "21231",
            streets: [
              "S Broadway",
              "Aliceanna St",
              "Thames St",
              "S Ann St",
              "Fleet St",
              "Lancaster St",
            ],
          },
        ],
        numbers: [600, 1800],
        lat: 39.283,
        lng: -76.592,
        spread: [0.003, 0.005],
        anchors: [
          {
            short: "10 min walk to the JHU medical campus",
            long: "The JHU medical campus is a 10-minute walk up Broadway, and the Under Armour and T. Rowe Price offices at Harbor East are 10 minutes the other way.",
          },
        ],
        weight: 1,
      },
      {
        name: "Remington",
        university: "johns-hopkins",
        blocks: [
          {
            zip: "21211",
            streets: ["W 27th St", "Huntingdon Ave", "Remington Ave", "W 26th St", "Miles Ave"],
          },
        ],
        numbers: [200, 2900],
        lat: 39.316,
        lng: -76.625,
        spread: [0.003, 0.004],
        anchors: [
          {
            short: "10 min walk to JHU",
            long: "JHU Homewood is a 10-minute walk, and the R. House food hall and the Remington Row shops are at the corner.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Columbus
  // ===========================================================================
  {
    slug: "columbus",
    count: 6,
    hostUniversities: ["ohio-state"],
    unitTypes: ["house", "apartment", "duplex", "apartment"],
    ac: 0.85,
    parking: 0.75,
    transit: 0.4,
    building: 0.3,
    prices: {
      shared: [400, 600],
      private: [600, 900],
      2: [1300, 1800],
      3: [1600, 2200],
      4: [1900, 2600],
    },
    neighborhoods: [
      {
        name: "University District",
        university: "ohio-state",
        blocks: [
          {
            zip: "43201",
            streets: [
              "Chittenden Ave",
              "E 13th Ave",
              "Summit St",
              "Indianola Ave",
              "E 16th Ave",
              "Neil Ave",
              "Frambes Ave",
            ],
          },
        ],
        numbers: [50, 2100],
        lat: 39.999,
        lng: -83.006,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "8 min walk to the Oval",
            long: "The Oval is an 8-minute walk and the Wexner Medical Center 12, and the 2 bus on High St reaches downtown in 20 minutes.",
          },
        ],
        weight: 2,
      },
      {
        name: "Short North",
        university: "ohio-state",
        blocks: [
          { zip: "43201", streets: ["Hamlet St", "E 1st Ave", "N Pearl St"] },
          { zip: "43215", streets: ["Hubbard Ave", "Buttles Ave", "N Park St", "Prescott St"] },
        ],
        numbers: [500, 1100],
        lat: 39.976,
        lng: -83.004,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "15 min walk to downtown",
            long: "Downtown and the Nationwide and Huntington offices are a 15-minute walk down High St, and the Short North galleries and the North Market are 5 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Italian Village",
        university: "ohio-state",
        blocks: [
          {
            zip: "43201",
            streets: ["N 4th St", "E 2nd Ave", "Mount Pleasant Ave", "E 4th Ave", "Kerr St"],
          },
        ],
        numbers: [600, 1200],
        lat: 39.979,
        lng: -82.996,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "walk to Short North and downtown",
            long: "The Short North is a 5-minute walk and downtown 20, and the Kroger on Neil is 10 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "German Village",
        university: "ohio-state",
        blocks: [
          {
            zip: "43206",
            streets: [
              "S 3rd St",
              "Mohawk St",
              "City Park Ave",
              "Jaeger St",
              "E Beck St",
              "Thurman Ave",
            ],
          },
        ],
        numbers: [500, 900],
        lat: 39.947,
        lng: -82.993,
        spread: [0.004, 0.004],
        anchors: [
          {
            short: "10 min walk to downtown",
            long: "Downtown and the Nationwide Children's campus are both a 10 to 15-minute walk, and Schiller Park and the Book Loft are 3 minutes.",
          },
        ],
        weight: 1,
      },
      {
        name: "Clintonville",
        university: "ohio-state",
        blocks: [
          {
            zip: "43202",
            streets: [
              "Calumet St",
              "Crestview Rd",
              "E North Broadway",
              "Indianola Ave",
              "W Tulane Rd",
            ],
          },
        ],
        numbers: [2800, 3600],
        lat: 40.022,
        lng: -83.012,
        spread: [0.005, 0.005],
        anchors: [
          {
            short: "10 min bike to Ohio State",
            long: "The Ohio State campus is a 10-minute bike ride down the Olentangy trail, and the Clintonville shops are a short walk.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Ann Arbor
  // ===========================================================================
  {
    slug: "ann-arbor",
    count: 6,
    hostUniversities: ["umich"],
    unitTypes: ["house", "apartment", "apartment", "duplex"],
    ac: 0.7,
    parking: 0.55,
    transit: 0.6,
    building: 0.3,
    prices: {
      shared: [500, 700],
      private: [700, 1100],
      2: [1700, 2300],
      3: [2200, 2900],
      4: [2700, 3500],
    },
    neighborhoods: [
      {
        name: "Central Campus",
        university: "umich",
        blocks: [
          {
            zip: "48104",
            streets: [
              "S University Ave",
              "E University Ave",
              "Church St",
              "S Forest Ave",
              "Hill St",
              "Oakland Ave",
              "Tappan Ave",
              "Packard St",
            ],
          },
        ],
        numbers: [500, 1300],
        lat: 42.273,
        lng: -83.735,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "5 min walk to the Diag",
            long: "The Diag is a 5-minute walk, and the Ross and engineering buildings on Central Campus are 8; the Blue buses to North Campus leave from C.C. Little.",
          },
        ],
        weight: 2,
      },
      {
        name: "Kerrytown",
        university: "umich",
        blocks: [
          {
            zip: "48104",
            streets: [
              "N 4th Ave",
              "N 5th Ave",
              "E Kingsley St",
              "Catherine St",
              "Detroit St",
              "E Ann St",
            ],
          },
        ],
        numbers: [200, 700],
        lat: 42.285,
        lng: -83.743,
        spread: [0.003, 0.004],
        anchors: [
          {
            short: "10 min walk to campus and the hospital",
            long: "Central Campus is a 10-minute walk and the Michigan Medicine hospital 12, and the Kerrytown market and the People's Food Co-op are at the corner.",
          },
        ],
        weight: 1,
      },
      {
        name: "Old West Side",
        university: "umich",
        blocks: [
          {
            zip: "48103",
            streets: [
              "W Liberty St",
              "W Washington St",
              "S 7th St",
              "Crest Ave",
              "W Jefferson St",
              "Mulholland Ave",
            ],
          },
        ],
        numbers: [300, 1000],
        lat: 42.277,
        lng: -83.757,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "12 min walk to downtown and campus",
            long: "Downtown is a 12-minute walk and Central Campus 20, and the Duolingo and Google offices on Main St are 10 minutes on foot.",
          },
        ],
        weight: 1,
      },
      {
        name: "Burns Park",
        university: "umich",
        blocks: [
          {
            zip: "48104",
            streets: [
              "Olivia Ave",
              "Wells St",
              "Lincoln Ave",
              "Granger Ave",
              "Baldwin Ave",
              "Cambridge Rd",
            ],
          },
        ],
        numbers: [900, 1500],
        lat: 42.266,
        lng: -83.731,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "12 min walk to Central Campus",
            long: "Central Campus is a 12-minute walk up Tappan and the Ross School 10, and Burns Park and the Packard St bus are around the corner.",
          },
        ],
        weight: 1,
      },
      {
        name: "North Campus",
        university: "umich",
        blocks: [
          {
            zip: "48105",
            streets: ["Plymouth Rd", "Nixon Rd", "Traver Rd", "Hubbard Rd", "Murfin Ave"],
          },
        ],
        numbers: [1500, 3300],
        lat: 42.301,
        lng: -83.705,
        spread: [0.004, 0.006],
        anchors: [
          {
            short: "5 min walk to North Campus engineering",
            long: "The North Campus engineering buildings are a 5-minute walk, the Northwood bus reaches Central Campus in 15 minutes, and the Kroger on Plymouth is 5 minutes.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Madison
  // ===========================================================================
  {
    slug: "madison",
    count: 6,
    hostUniversities: ["uw-madison"],
    unitTypes: ["apartment", "house", "flat", "apartment"],
    ac: 0.7,
    parking: 0.5,
    transit: 0.6,
    building: 0.3,
    prices: {
      shared: [450, 650],
      private: [650, 950],
      2: [1400, 1900],
      3: [1800, 2400],
      4: [2200, 2900],
    },
    neighborhoods: [
      {
        name: "Downtown",
        university: "uw-madison",
        blocks: [
          {
            zip: "53703",
            streets: [
              "W Gorham St",
              "W Johnson St",
              "N Henry St",
              "W Dayton St",
              "N Bassett St",
              "W Mifflin St",
              "N Carroll St",
            ],
          },
        ],
        numbers: [100, 700],
        lat: 43.073,
        lng: -89.393,
        spread: [0.003, 0.005],
        anchors: [
          {
            short: "8 min walk to Bascom Hill",
            long: "Bascom Hill and the Memorial Union are an 8-minute walk down State St, and the Epic shuttle picks up at the Capitol Square.",
          },
        ],
        weight: 2,
      },
      {
        name: "Langdon",
        university: "uw-madison",
        blocks: [
          {
            zip: "53703",
            streets: ["Langdon St", "N Frances St", "N Lake St", "W Gilman St", "Iota Ct"],
          },
        ],
        numbers: [100, 700],
        lat: 43.077,
        lng: -89.396,
        spread: [0.003, 0.004],
        anchors: [
          {
            short: "5 min walk to campus",
            long: "The Memorial Union and campus are a 5-minute walk, and the Capitol Square farmers market is 10 minutes the other way.",
          },
        ],
        weight: 1,
      },
      {
        name: "Near East Side",
        university: "uw-madison",
        blocks: [
          {
            zip: "53703",
            streets: [
              "Williamson St",
              "Jenifer St",
              "S Few St",
              "Spaight St",
              "S Ingersoll St",
              "Rutledge St",
            ],
          },
        ],
        numbers: [800, 1500],
        lat: 43.082,
        lng: -89.366,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "15 min bike to campus along the lake",
            long: "Campus is a 15-minute bike ride along the Lake Monona path, and the Willy St Co-op is a 3-minute walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "Vilas",
        university: "uw-madison",
        blocks: [
          { zip: "53715", streets: ["Vilas Ave", "S Mills St", "Drake St", "S Orchard St"] },
          { zip: "53711", streets: ["Chandler St", "Spooner St"] },
        ],
        numbers: [800, 1500],
        lat: 43.062,
        lng: -89.407,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "10 min walk to Union South",
            long: "Union South and the engineering campus are a 10-minute walk, the UW Hospital is 15 minutes on the 80 bus, and Vilas Park and the zoo are around the corner.",
          },
        ],
        weight: 1,
      },
      {
        name: "Regent",
        university: "uw-madison",
        blocks: [
          {
            zip: "53726",
            streets: ["Regent St", "Breese Terrace", "Allen St", "Kendall Ave", "N Franklin Ave"],
          },
        ],
        numbers: [1500, 2300],
        lat: 43.068,
        lng: -89.41,
        spread: [0.003, 0.004],
        anchors: [
          {
            short: "5 min walk to engineering campus",
            long: "The engineering campus and Camp Randall are a 5-minute walk, and the 80 bus reaches the UW Hospital in 10 minutes.",
          },
        ],
        weight: 1,
      },
    ],
  },

  // ===========================================================================
  // Irvine
  // ===========================================================================
  {
    slug: "irvine",
    count: 6,
    hostUniversities: ["uc-irvine"],
    unitTypes: ["apartment", "condo", "townhouse", "apartment"],
    ac: 0.95,
    parking: 0.98,
    transit: 0.2,
    building: 0.6,
    prices: {
      shared: [750, 950],
      private: [1100, 1550],
      2: [2800, 3600],
      3: [3500, 4400],
      4: [4100, 5000],
    },
    neighborhoods: [
      {
        name: "University Park",
        university: "uc-irvine",
        blocks: [
          {
            zip: "92612",
            streets: [
              "Harvard Ave",
              "Michelson Dr",
              "University Dr",
              "Carlson Ave",
              "Berkeley Ave",
              "Stanford",
            ],
          },
        ],
        numbers: [1, 400],
        lat: 33.656,
        lng: -117.826,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "10 min bike to UCI",
            long: "UCI's campus is a 10-minute bike ride, and the Irvine Business Complex and the Google office on Jamboree are 10 minutes on the 79 bus.",
          },
        ],
        weight: 2,
      },
      {
        name: "University Town Center",
        university: "uc-irvine",
        blocks: [
          {
            zip: "92612",
            streets: ["Campus Dr", "Arroyo Dr", "Verano Rd", "Adobe Cir", "Stanford Ct"],
          },
        ],
        numbers: [1, 300],
        lat: 33.649,
        lng: -117.839,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "5 min walk to UCI",
            long: "UCI is a 5-minute walk across Campus Dr, the Trader Joe's at University Center is 3 minutes, and the Blizzard and Broadcom campuses are 10 minutes by car.",
          },
        ],
        weight: 1,
      },
      {
        name: "Woodbridge",
        university: "uc-irvine",
        blocks: [
          {
            zip: "92604",
            streets: [
              "Lake Rd",
              "Alton Pkwy",
              "Barranca Pkwy",
              "Yale Ave",
              "Yale Loop",
              "Springbrook",
            ],
          },
        ],
        numbers: [1, 400],
        lat: 33.68,
        lng: -117.806,
        spread: [0.005, 0.006],
        anchors: [
          {
            short: "15 min drive to UCI or the Spectrum",
            long: "UCI and the Irvine Spectrum offices are both a 15-minute drive, and the two Woodbridge lakes and the Albertsons are a 5-minute walk.",
          },
        ],
        weight: 1,
      },
      {
        name: "Turtle Rock",
        university: "uc-irvine",
        blocks: [
          {
            zip: "92603",
            streets: ["Turtle Rock Dr", "Ridgeline Dr", "Hillgate", "Cambridge", "Starcrest"],
          },
        ],
        numbers: [1, 300],
        lat: 33.637,
        lng: -117.813,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "8 min bike to UCI",
            long: "UCI's campus is an 8-minute bike ride down Turtle Rock Dr, and the Anteater Express stops at Turtle Rock Community Park.",
          },
        ],
        weight: 1,
      },
      {
        name: "Irvine Spectrum",
        university: "uc-irvine",
        blocks: [
          {
            zip: "92618",
            streets: [
              "Spectrum Center Dr",
              "Technology Dr",
              "Pacifica",
              "Innovation Dr",
              "Gateway Blvd",
            ],
          },
        ],
        numbers: [1, 600],
        lat: 33.652,
        lng: -117.744,
        spread: [0.004, 0.005],
        anchors: [
          {
            short: "walk to the Spectrum offices",
            long: "The Irvine Spectrum offices and the Apple and Amazon buildings on Technology Dr are a 5 to 10-minute walk, and UCI is a 12-minute drive.",
          },
        ],
        weight: 1,
      },
    ],
  },
];
