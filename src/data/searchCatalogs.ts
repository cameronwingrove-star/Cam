import {
  AppState,
  CarListingItem,
  HouseViewingItem,
  VectorFilterId,
} from '../types';
import {
  buildHouseGallery,
  buildCarGallery,
  calculateUk30YearMortgage,
} from '../utils/visualGalleryGenerator';

const rawHouses: Omit<HouseViewingItem, 'imageUrl' | 'gallery'>[] = [
  {
    id: 'house-rushden-1',
    title: '3-Bed Victorian Bay-Fronted Terraced House · Garden & Off-Road Parking',
    address: '14 Victoria Road, Rushden',
    postcode: 'NN10 0AS',
    price: 195000,
    bedrooms: 3,
    bathrooms: 1,
    propertyType: 'Terraced House · Freehold (Purchase Only)',
    houseCategory: 'Terraced',
    tenure: 'Freehold · 100% Outright Purchase Only',
    gardenDetails: '65ft South-Facing Enclosed Rear Lawn, Sandstone Patio & Timber Shed',
    parkingDetails: 'Block-Paved Front Driveway Bay + Resident Side-Street Parking',
    floorAreaSqFt: 985,
    councilTaxBand: 'Band B (£1,685/yr)',
    yearBuilt: '1905 (Established Period Brick · Non-New-Build)',
    isNewBuild: false,
    isBuyingScheme: false,
    isRetirement: false,
    epc: 'C (74)',
    portal: 'Rightmove',
    description:
      'Established 3-bedroom bay-fronted Victorian terraced house (100% Freehold outright purchase—no buying schemes or new-build premiums). Features refitted shaker kitchen/diner, 2024 Worcester Bosch combi boiler, 65ft enclosed south-facing rear garden with patio, and private block-paved off-road parking bay.',
    agentName: 'Simpson & Weekley Estate Agents (Rushden)',
    agentPhone: '01933 418917',
    agentEmail: 'rushden@simpsonandweekley.co.uk',
    portalUrl:
      'https://www.rightmove.co.uk/property-for-sale/find.html?searchLocation=Rushden&minPrice=180000&maxPrice=210000&radius=5.0&propertyTypes=detached%2Csemi-detached%2Cterraced&mustHave=garden%2Cparking&dontShow=newHome%2Cretirement%2CsharedOwnership',
    viewingSecured: false,
    addedAt: 'Latest Listing · Today',
  },
  {
    id: 'house-rushden-2',
    title: '2-Bed Traditional Semi-Detached House · 2-Car Driveway, Garage & Lawn Garden',
    address: '28 Kimbolton Road, Higham Ferrers',
    postcode: 'NN10 8DU',
    price: 205000,
    bedrooms: 2,
    bathrooms: 1,
    propertyType: 'Semi-Detached House · Freehold (Purchase Only)',
    houseCategory: 'Semi-Detached',
    tenure: 'Freehold · 100% Outright Purchase Only',
    gardenDetails: 'Enclosed Rear Lawn Garden with Raised Timber Decking & Side Gate',
    parkingDetails: 'Private Tandem Tarmac Driveway (2 Cars) + Single Brick Garage',
    floorAreaSqFt: 860,
    councilTaxBand: 'Band B (£1,685/yr)',
    yearBuilt: '1968 (Established Brick Semi · Non-New-Build)',
    isNewBuild: false,
    isBuyingScheme: false,
    isRetirement: false,
    epc: 'C (76)',
    portal: 'Zoopla',
    description:
      'Sought-after established Higham Ferrers semi-detached freehold house with rapid A6/A45 access for Bedford & AMXL commutes. Features 2 generous double bedrooms, private 2-car driveway plus brick garage, and a secluded enclosed rear lawn garden. Outright purchase only—chain-free vendor.',
    agentName: 'Charles Orlebar Estate Agents',
    agentPhone: '01933 313600',
    agentEmail: 'sales@charlesorlebar.co.uk',
    portalUrl:
      'https://www.zoopla.co.uk/for-sale/property/rushden/?price_max=210000&price_min=180000&radius=5&is_new_home=false&is_retirement_home=false&is_shared_ownership=false',
    viewingSecured: false,
    addedAt: 'Added 24h ago',
  },
  {
    id: 'house-rushden-3',
    title: '3-Bed End-of-Terrace House · Private Driveway, Garden & Workshop',
    address: '7 Fitzwilliam Street, Rushden',
    postcode: 'NN10 9YW',
    price: 189950,
    bedrooms: 3,
    bathrooms: 1,
    propertyType: 'Terraced House · Freehold (Purchase Only)',
    houseCategory: 'Terraced',
    tenure: 'Freehold · 100% Outright Purchase Only',
    gardenDetails: '75ft Walled & Fenced Rear Garden with Insulated Garden Office/Workshop',
    parkingDetails: 'Private Side Driveway for 2 Vehicles with Gated Rear Access',
    floorAreaSqFt: 960,
    councilTaxBand: 'Band B (£1,685/yr)',
    yearBuilt: '1935 (Established Inter-War Brick · Non-New-Build)',
    isNewBuild: false,
    isBuyingScheme: false,
    isRetirement: false,
    epc: 'C (71)',
    portal: 'Rightmove',
    description:
      'Spacious 3-bedroom established end-of-terrace house offering 960 sq.ft of freehold living space, open-plan lounge/diner, utility room, private 2-car side driveway, and a 75ft rear garden with insulated workshop. Quiet residential street ideal for 14:00–20:30 post-shift sleep.',
    agentName: 'Richard James Estate Agents Rushden',
    agentPhone: '01933 418888',
    agentEmail: 'rushden@richardjames.net',
    portalUrl:
      'https://www.rightmove.co.uk/property-for-sale/find.html?searchLocation=Rushden&minPrice=180000&maxPrice=210000&radius=5.0&propertyTypes=detached%2Csemi-detached%2Cterraced&mustHave=garden%2Cparking&dontShow=newHome%2Cretirement%2CsharedOwnership',
    viewingSecured: false,
    addedAt: 'Added 2 days ago',
  },
  {
    id: 'house-rushden-4',
    title: '3-Bed Established Semi-Detached House · Double Driveway & Landscaped Garden',
    address: '42 Hayway, Rushden',
    postcode: 'NN10 6AG',
    price: 210000,
    bedrooms: 3,
    bathrooms: 2,
    propertyType: 'Semi-Detached House · Freehold (Purchase Only)',
    houseCategory: 'Semi-Detached',
    tenure: 'Freehold · 100% Outright Purchase Only',
    gardenDetails: 'Private Landscaped Rear Garden with Lawn, Patio & Pergola Seating',
    parkingDetails: 'Side-by-Side Private Block-Paved Driveway for 2 Cars',
    floorAreaSqFt: 1015,
    councilTaxBand: 'Band C (£1,932/yr)',
    yearBuilt: '1998 (Established Cul-De-Sac Brick Home · Non-New-Build)',
    isNewBuild: false,
    isBuyingScheme: false,
    isRetirement: false,
    epc: 'B (82)',
    portal: 'Zoopla',
    description:
      'Established 1998 brick semi-detached family house (not a new build or buying scheme) in a quiet Rushden cul-de-sac. Features en-suite master bedroom, downstairs cloakroom WC, side-by-side 2-car driveway, and French doors opening onto an enclosed landscaped rear lawn and patio garden.',
    agentName: 'Taylors Estate Agents Rushden',
    agentPhone: '01933 589310',
    agentEmail: 'rushden@taylorsestateagents.co.uk',
    portalUrl:
      'https://www.zoopla.co.uk/for-sale/property/rushden/?price_max=210000&price_min=180000&radius=5&is_new_home=false&is_retirement_home=false&is_shared_ownership=false',
    viewingSecured: false,
    addedAt: 'Top Match · EPC B',
  },
  {
    id: 'house-rushden-5',
    title: '3-Bed Brick & Stone Terraced House · 85ft Rear Garden & Rear Carport Parking',
    address: '19 College Street, Irthlingborough (3.2mi from Rushden)',
    postcode: 'NN9 5TU',
    price: 185000,
    bedrooms: 3,
    bathrooms: 1,
    propertyType: 'Terraced House · Freehold (Purchase Only)',
    houseCategory: 'Terraced',
    tenure: 'Freehold · 100% Outright Purchase Only',
    gardenDetails: 'Generous 85ft Enclosed Rear Lawn Garden, Conservatory & Vegetable Plot',
    parkingDetails: 'Private Gated Rear Driveway & Covered Carport (Accessed via Service Lane)',
    floorAreaSqFt: 950,
    councilTaxBand: 'Band B (£1,685/yr)',
    yearBuilt: '1920 (Established Character Terrace · Non-New-Build)',
    isNewBuild: false,
    isBuyingScheme: false,
    isRetirement: false,
    epc: 'C (73)',
    portal: 'OnTheMarket',
    description:
      'High-value 3-bedroom established freehold terraced house at £185,000 (86.5% LTV with £25k deposit). Includes conservatory dining room, huge 85ft enclosed rear lawn garden, and private gated rear driveway/carport parking. Outright purchase only.',
    agentName: 'Henderson Connellan Wellingborough',
    agentPhone: '01933 276622',
    agentEmail: 'wellingborough@hendersonconnellan.co.uk',
    portalUrl:
      'https://www.rightmove.co.uk/property-for-sale/find.html?searchLocation=Rushden&minPrice=180000&maxPrice=210000&radius=5.0&propertyTypes=detached%2Csemi-detached%2Cterraced&mustHave=garden%2Cparking&dontShow=newHome%2Cretirement%2CsharedOwnership',
    viewingSecured: false,
    addedAt: 'Best LTV Value',
  },
  {
    id: 'house-rushden-6',
    title: '3-Bed Established Detached House · Integral Garage, Driveway & Wrap-Around Garden',
    address: '11 Tennyson Road, Rushden',
    postcode: 'NN10 9QF',
    price: 209950,
    bedrooms: 3,
    bathrooms: 1,
    propertyType: 'Detached House · Freehold (Purchase Only)',
    houseCategory: 'Detached',
    tenure: 'Freehold · 100% Outright Purchase Only',
    gardenDetails: 'Private Enclosed Rear & Side Lawn Garden with Mature Trees & Sun Patio',
    parkingDetails: 'Integral Brick Garage + Private 2-Car Driveway',
    floorAreaSqFt: 1040,
    councilTaxBand: 'Band C (£1,932/yr)',
    yearBuilt: '1986 (Established Two-Storey Detached · Non-New-Build)',
    isNewBuild: false,
    isBuyingScheme: false,
    isRetirement: false,
    epc: 'C (78)',
    portal: 'Rightmove',
    description:
      'Rare established 2-storey 3-bedroom detached freehold house (100% outright purchase, no retirement or buying schemes) with integral garage, 2-car private driveway, and enclosed rear garden. Zero adjoining party walls provide maximum acoustic isolation for 14:00–20:30 post-shift sleep.',
    agentName: 'Simpson & Weekley Estate Agents (Rushden)',
    agentPhone: '01933 418917',
    agentEmail: 'rushden@simpsonandweekley.co.uk',
    portalUrl:
      'https://www.rightmove.co.uk/property-for-sale/find.html?searchLocation=Rushden&minPrice=180000&maxPrice=210000&radius=5.0&propertyTypes=detached%2Csemi-detached%2Cterraced&mustHave=garden%2Cparking&dontShow=newHome%2Cretirement%2CsharedOwnership',
    viewingSecured: false,
    addedAt: 'Detached · Shift-Sleep Optimal',
  },
];

const houseBrickThemes: Record<string, { brick: string; roof: string; door: string }> = {
  'house-rushden-1': { brick: '#991b1b', roof: '#1e293b', door: '#1e3a8a' },
  'house-rushden-2': { brick: '#b45309', roof: '#334155', door: '#065f46' },
  'house-rushden-3': { brick: '#7c2d12', roof: '#1e293b', door: '#701a75' },
  'house-rushden-4': { brick: '#a16207', roof: '#0f172a', door: '#0f766e' },
  'house-rushden-5': { brick: '#9a3412', roof: '#334155', door: '#1d4ed8' },
  'house-rushden-6': { brick: '#854d0e', roof: '#1e293b', door: '#047857' },
};

export const DEFAULT_HOUSE_SEARCH_RESULTS: HouseViewingItem[] = rawHouses.map((h) => {
  const theme = houseBrickThemes[h.id] || { brick: '#991b1b', roof: '#1e293b', door: '#1e3a8a' };
  const mCalc = calculateUk30YearMortgage(h.price, 25000);
  const gallery = buildHouseGallery({
    id: h.id,
    address: h.address,
    postcode: h.postcode,
    price: h.price,
    bedrooms: h.bedrooms,
    bathrooms: h.bathrooms,
    houseCategory: h.houseCategory || 'Terraced',
    brickTone: theme.brick,
    roofTone: theme.roof,
    doorColor: theme.door,
    gardenSummary: h.gardenDetails || 'Private Enclosed Rear Garden & Patio',
    parkingSummary: h.parkingDetails || 'Private Off-Road Driveway Parking',
    floorAreaSqFt: h.floorAreaSqFt || 950,
    epc: h.epc,
  });
  return {
    ...h,
    ukHouseCategory: h.houseCategory || 'Terraced',
    purchaseOnly: true,
    predictedMonthlyMortgage30Yr: mCalc.monthlyRepayment,
    mortgageRatePct: mCalc.annualInterestRatePct,
    mortgageLoanAmount: mCalc.loanAmount,
    imageUrl: gallery[0].imageUrl,
    gallery,
  };
});

const rawCars: Omit<CarListingItem, 'imageUrl' | 'gallery'>[] = [
  {
    id: 'car-bedford-1',
    title: 'Toyota Yaris 1.33 Dual VVT-i Icon Multidrive S (Automatic)',
    year: 2014,
    price: 2995,
    mileage: 64200,
    transmission: 'Automatic',
    fuelType: 'Petrol · ULEZ Compliant',
    engineSize: '1.33L Chain-Driven',
    insuranceGroup: 'Group 10E (Low)',
    motExpiry: '11 Months Remaining (Zero Advisories)',
    roadTaxAnnual: '£35 / year',
    mpgCombined: '54.3 MPG Combined',
    bootCapacityLitres: 286,
    serviceHistorySummary: 'Full 9-Stamp Main Dealer & Specialist History',
    colorName: 'Tyrol Silver Metallic',
    sellerName: 'Bedford Trade & Auto Centre',
    sellerLocation: 'Bedford, MK42 (2.4 miles)',
    sellerPhone: '01234 862910',
    sellerEmail: 'sales@bedfordautocentre.co.uk',
    portalUrl:
      'https://www.autotrader.co.uk/car-search?postcode=MK401AA&radius=20&price-to=3000&transmission=Automatic&sort=mileage',
    description:
      'Bulletproof Japanese Multidrive-S automatic with full 9-stamp service history, colour reversing camera, Bluetooth audio, £35/yr road tax, and 54.3 MPG combined. Leaves £344.75 buffer inside your £3,339.75 Car Vault for dashcam & full tank of fuel.',
    inspectionSecured: false,
  },
  {
    id: 'car-bedford-2',
    title: 'Honda Jazz 1.4 i-VTEC ES Plus CVT Automatic (5-Door)',
    year: 2013,
    price: 2850,
    mileage: 68900,
    transmission: 'Automatic',
    fuelType: 'Petrol · ULEZ Compliant',
    engineSize: '1.4L i-VTEC Chain',
    insuranceGroup: 'Group 13E (Low)',
    motExpiry: '12 Months Fresh MOT (Zero Advisories)',
    roadTaxAnnual: '£160 / year',
    mpgCombined: '51.4 MPG Combined',
    bootCapacityLitres: 399,
    serviceHistorySummary: '8 Service Stamps · Gearbox Fluid Changed at 58k',
    colorName: 'Azure Blue Metallic',
    sellerName: 'Kempston Motor Village',
    sellerLocation: 'Kempston, Bedford, MK42 (3.1 miles)',
    sellerPhone: '01234 854321',
    sellerEmail: 'enquiries@kempstonmotors.co.uk',
    portalUrl:
      'https://www.autotrader.co.uk/car-search?postcode=MK401AA&radius=20&price-to=3000&transmission=Automatic&sort=mileage',
    description:
      'Legendary Honda i-VTEC reliability with Magic Folding Rear Seats (399L boot expanding to 1,320L—ideal for moving house boxes & furniture!), cruise control, climate AC, and 2 keys. HPI Clear with 3-month warranty.',
    inspectionSecured: false,
  },
  {
    id: 'car-bedford-3',
    title: 'Suzuki Swift 1.2 SZ4 Automatic (Torque Converter Auto)',
    year: 2014,
    price: 2790,
    mileage: 59400,
    transmission: 'Automatic',
    fuelType: 'Petrol · ULEZ Compliant',
    engineSize: '1.2L 94 BHP Chain',
    insuranceGroup: 'Group 9E (Ultra-Low First Car)',
    motExpiry: '10 Months MOT Remaining',
    roadTaxAnnual: '£150 / year',
    mpgCombined: '50.4 MPG Combined',
    bootCapacityLitres: 211,
    serviceHistorySummary: '7 Service Stamps · 2 Former Keepers',
    colorName: 'Cool White Pearl',
    sellerName: 'Great Denham Garage Ltd',
    sellerLocation: 'Bedford, MK40 (1.8 miles)',
    sellerPhone: '01234 340911',
    sellerEmail: 'bookings@greatdenhamgarage.co.uk',
    portalUrl:
      'https://www.autotrader.co.uk/car-search?postcode=MK401AA&radius=20&price-to=3000&transmission=Automatic&sort=mileage',
    description:
      'Under 60k miles! Proper 4-speed torque-converter automatic (not automated manual), keyless push-button start, automatic headlights, USB/Bluetooth audio, and Group 9E insurance—perfect for newly passed Bedford automatic license holders.',
    inspectionSecured: false,
  },
  {
    id: 'car-bedford-4',
    title: 'Hyundai i10 1.2 Active Automatic (5-Door Hatchback)',
    year: 2014,
    price: 2495,
    mileage: 61800,
    transmission: 'Automatic',
    fuelType: 'Petrol · ULEZ Compliant',
    engineSize: '1.2L Kappa Chain',
    insuranceGroup: 'Group 8E (Lowest Insurance)',
    motExpiry: '12 Months Fresh MOT',
    roadTaxAnnual: '£160 / year',
    mpgCombined: '49.6 MPG Combined',
    bootCapacityLitres: 252,
    serviceHistorySummary: '8 Service Stamps · Recent New Tyres & Brakes',
    colorName: 'Sleek Graphite Grey',
    sellerName: 'Priory Marina Cars Bedford',
    sellerLocation: 'Bedford, MK41 (2.0 miles)',
    sellerPhone: '01234 218700',
    sellerEmail: 'info@priorymarinacars.co.uk',
    portalUrl:
      'https://www.gumtree.com/search?search_category=cars&search_location=Bedford&max_price=3000&transmission=automatic',
    description:
      'Lowest running costs in Bedfordshire: £844.75 under your £3,339.75 Car Vault cap! Smooth conventional automatic gearbox, heated mirrors, 4x electric windows, AUX/USB, and effortless bay/parallel parking across Bedford & Rushden.',
    inspectionSecured: false,
  },
  {
    id: 'car-bedford-5',
    title: 'Mazda2 1.5 Tamura Automatic (5-Door Sport Styling)',
    year: 2013,
    price: 2950,
    mileage: 66100,
    transmission: 'Automatic',
    fuelType: 'Petrol · ULEZ Compliant',
    engineSize: '1.5L Timing-Chain',
    insuranceGroup: 'Group 14E',
    motExpiry: '9 Months MOT · Full Service Just Done',
    roadTaxAnnual: '£190 / year',
    mpgCombined: '48.7 MPG Combined',
    bootCapacityLitres: 250,
    serviceHistorySummary: '9 Service Stamps · Fresh Oil & Filter Service',
    colorName: 'Velocity Red Mica',
    sellerName: 'A6 Rushden & Bedford Motors',
    sellerLocation: 'Sharnbrook / A6 Corridor, MK44 (6.5 miles)',
    sellerPhone: '01234 781440',
    sellerEmail: 'sales@a6motors.co.uk',
    portalUrl:
      'https://www.autotrader.co.uk/car-search?postcode=MK401AA&radius=20&price-to=3000&transmission=Automatic&sort=mileage',
    description:
      'Located right on the A6 corridor between Rushden and Bedford! Conventional torque-converter automatic, maintenance-free timing chain, 16-inch alloy wheels, air conditioning, and rock-solid motorway stability for 00:30 AMXL commutes.',
    inspectionSecured: false,
  },
];

const carColorThemes: Record<string, { hex: string; accent: string; reg: string }> = {
  'car-bedford-1': { hex: '#94a3b8', accent: '#475569', reg: 'BD14 YRS' },
  'car-bedford-2': { hex: '#0284c7', accent: '#1e3a8a', reg: 'MK63 JZZ' },
  'car-bedford-3': { hex: '#e2e8f0', accent: '#64748b', reg: 'LU14 SWF' },
  'car-bedford-4': { hex: '#475569', accent: '#1e293b', reg: 'NK14 HYN' },
  'car-bedford-5': { hex: '#dc2626', accent: '#7f1d1d', reg: 'AP63 MZD' },
};

export const DEFAULT_CAR_SEARCH_RESULTS: CarListingItem[] = rawCars.map((c) => {
  const theme = carColorThemes[c.id] || { hex: '#38bdf8', accent: '#0369a1', reg: 'BD14 AUT' };
  const gallery = buildCarGallery({
    id: c.id,
    title: c.title,
    year: c.year,
    price: c.price,
    mileage: c.mileage,
    bodyColorHex: theme.hex,
    bodyAccentHex: theme.accent,
    colorName: c.colorName || 'Metallic Silver',
    regPlate: theme.reg,
    engineSize: c.engineSize,
    insuranceGroup: c.insuranceGroup,
    motExpiry: c.motExpiry,
    mpgCombined: c.mpgCombined || '51 MPG',
    roadTaxAnnual: c.roadTaxAnnual || '£150/yr',
    bootCapacityLitres: c.bootCapacityLitres || 280,
    sellerName: c.sellerName,
  });
  return {
    ...c,
    transmissionDetail: 'Smooth Automatic (2-Pedal)',
    fuelEconomyMpg: c.mpgCombined || '51.4 MPG',
    doorsAndSeats: '5-Door · 5 Seats',
    imageUrl: gallery[0].imageUrl,
    gallery,
  };
});
export { calculateUk30YearMortgage };

export interface UnifiedLogEntry {
  id: string;
  vector: VectorFilterId;
  vectorLabel: string;
  typeLabel: string;
  timestamp: string;
  title: string;
  summary: string;
  statusBadge: string;
  aiExaminePrompt: string;
}

export function buildUnifiedTelemetryLogs(state: AppState): UnifiedLogEntry[] {
  const entries: UnifiedLogEntry[] = [];

  // 1. Universal Action Journal entries (every live action in the app)
  (state.actionJournal || []).forEach((act) => {
    entries.push({
      id: `act-${act.id}`,
      vector: act.vector,
      vectorLabel: act.vector,
      typeLabel: `Action Log · ${act.category}`,
      timestamp: act.timestamp,
      title: act.title,
      summary: act.detail + (act.metricsSnapshot ? ` (${act.metricsSnapshot})` : ''),
      statusBadge: 'LOGGED ACTION',
      aiExaminePrompt: `Perform a deep forensic AI examination on this specific logged action [${act.vector} - ${act.category}]: "${act.title}" (${act.detail}) logged at ${act.timestamp}. Explain its exact impact on my current Lifecycle Stage (${state.currentLifecycleStage}), my £25k House Deposit & £3k Emergency Fund velocity, my shift energy recovery, and provide 2 concrete next-step optimizations.`,
    });
  });

  // 2. V01: Property Milestones & Secured House Viewings (Property searches & mortgage steps gated until £25k deposit is secured)
  const isDepositSecured = Boolean(
    state.testingUnlockMode ||
      state.depositCapital >= (state.depositTarget || 25000) ||
      state.currentLifecycleStage === 'stage3_house_with_car' ||
      state.currentLifecycleStage === 'stage4_long_term_wealth'
  );

  const houseSteps: { key: keyof typeof state.houseBuyingSteps; label: string }[] = isDepositSecured
    ? [
        { key: 'hb1', label: 'Step 01: Initial Capital (£20k–£25k Baseline)' },
        { key: 'hb2', label: 'Step 02: Mortgage Broker & Official AIP' },
        { key: 'hb3', label: 'Step 03: Property Viewings & £3k Emergency Fund' },
        { key: 'hb4', label: 'Step 04: Offer & Solicitor Instruction' },
        { key: 'hb5', label: 'Step 05: Exchange of Contracts (10% Deposit)' },
        { key: 'hb6', label: 'Step 06: Completion Day & Move-In' },
      ]
    : [{ key: 'hb1', label: 'Step 01: Initial Capital (£25,000 Deposit & £3,000 Emergency Shield)' }];

  houseSteps.forEach((step) => {
    const done = state.houseBuyingSteps[step.key];
    entries.push({
      id: `v01-step-${step.key}`,
      vector: 'V01',
      vectorLabel: 'V01 · Property & £3k EF',
      typeLabel: 'Deposit & Shield Milestone',
      timestamp: done ? 'COMPLETED ✓' : 'PENDING',
      title: step.label,
      summary: `Deposit: £${state.depositCapital.toLocaleString()}/£${state.depositTarget.toLocaleString()} · £3k Emergency Fund: £${(state.emergencyFund || 0).toLocaleString()}/£3,000 · Furniture Vault: £${state.furnitureStash.toLocaleString()}/£3,000.`,
      statusBadge: done ? 'VERIFIED ✓' : 'IN PROGRESS',
      aiExaminePrompt: `Examine Vector 01 Milestone "${step.label}" (Status: ${done ? 'COMPLETED' : 'PENDING'}). Current Deposit: £${state.depositCapital.toLocaleString()}/£${state.depositTarget.toLocaleString()}, Emergency Fund: £${(state.emergencyFund || 0).toLocaleString()}/£3,000, Furniture Stash: £${state.furnitureStash.toLocaleString()}/£3,000. Give me a detailed breakdown of what is needed next for this milestone.`,
    });
  });

  if (isDepositSecured) {
    (state.securedHouseViewings || []).forEach((house) => {
      entries.push({
        id: `v01-viewing-${house.id}`,
        vector: 'V01',
        vectorLabel: 'V01 · Property & Viewings',
        typeLabel: house.viewingSecured ? 'House Viewing Secured ✓' : 'Saved Property Listing',
        timestamp: house.viewingDate
          ? `${house.viewingDate} ${house.viewingTime || ''}`.trim()
          : house.addedAt,
        title: `${house.address}, ${house.postcode} (£${house.price.toLocaleString()})`,
        summary: `${house.title} · ${house.bedrooms} Bed, ${house.bathrooms} Bath · EPC ${house.epc} · Agent: ${house.agentName} (${house.agentPhone}). ${house.viewingNotes ? `Notes: ${house.viewingNotes}` : ''}`,
        statusBadge: house.viewingSecured ? 'VIEWING SECURED ✓' : 'LISTED',
        aiExaminePrompt: `Perform a complete property & mortgage suitability audit on this house viewing entry:
• Address: ${house.address}, ${house.postcode}
• Asking Price: £${house.price.toLocaleString()} (${house.bedrooms} bed, ${house.propertyType}, EPC ${house.epc})
• Estate Agent: ${house.agentName} (${house.agentPhone})
• Viewing Status: ${house.viewingSecured ? `SECURED for ${house.viewingDate || 'Upcoming'} ${house.viewingTime || ''}` : 'Not booked yet'}
• Notes: ${house.viewingNotes || house.description}
Calculate exact LTV with my £${state.depositCapital.toLocaleString()} current / £25,000 target deposit, estimated monthly mortgage vs current rent, and list 5 critical questions I must ask the estate agent at the viewing.`,
      });
    });
  }

  // 3. V02: Driving Stages, Hours, Manoeuvres & Car Search Shortlist
  const drivingStages = [
    { key: 'theoryBooked', label: 'DVSA Stage 01: Bedford Theory Test Booked', done: state.driving.theoryBooked },
    { key: 'theoryPassed', label: 'DVSA Stage 02: Theory Test Passed (95%+)', done: state.driving.theoryPassed },
    { key: 'practicalBooked', label: 'DVSA Stage 03: Bedford Practical Test Booked', done: state.driving.practicalBooked },
    { key: 'practicalPassed', label: 'DVSA Stage 04: Automatic Practical Test Passed', done: state.driving.practicalPassed },
    { key: 'carAcquired', label: 'DVSA Stage 05: Cash Automatic Vehicle Acquired', done: state.driving.carAcquired },
  ];
  drivingStages.forEach((ds) => {
    entries.push({
      id: `v02-stage-${ds.key}`,
      vector: 'V02',
      vectorLabel: 'V02 · Driving & Mobility',
      typeLabel: 'DVSA Pipeline Node',
      timestamp: ds.done ? 'COMPLETED ✓' : 'ACTIVE TARGET',
      title: ds.label,
      summary: `Automatic Practical Hours Logged: ${state.driving.hoursLogged} / 30 hrs · Manoeuvres mastered: ${Object.values(state.driving.manoeuvres || {}).filter(Boolean).length} / 8.`,
      statusBadge: ds.done ? 'PASSED ✓' : 'PENDING',
      aiExaminePrompt: `Examine Vector 02 Driving Milestone "${ds.label}" (Status: ${ds.done ? 'COMPLETED' : 'PENDING'}, Hours Logged: ${state.driving.hoursLogged}/30, Manoeuvres: ${JSON.stringify(state.driving.manoeuvres)}). Provide a tactical Bedford DVSA test preparation and lesson optimization plan.`,
    });
  });

  (state.carSearchShortlist || [])
    .filter((c) => c.inspectionSecured)
    .forEach((car) => {
      entries.push({
        id: `v02-car-${car.id}`,
        vector: 'V02',
        vectorLabel: 'V02 · Driving & Car Search',
        typeLabel: 'Vehicle Inspection / Test Drive Secured ✓',
        timestamp: car.inspectionDate || 'Secured',
        title: `${car.year} ${car.title} — £${car.price.toLocaleString()}`,
        summary: `${car.mileage.toLocaleString()} miles · ${car.insuranceGroup} · ${car.motExpiry} · Seller: ${car.sellerName} (${car.sellerLocation}). ${car.notes || ''}`,
        statusBadge: 'INSPECTION BOOKED ✓',
        aiExaminePrompt: `Examine this shortlisted automatic vehicle in detail:
• Vehicle: ${car.year} ${car.title} (£${car.price.toLocaleString()}, ${car.mileage.toLocaleString()} miles)
• Specs: ${car.engineSize}, ${car.insuranceGroup}, ${car.motExpiry}
• Seller: ${car.sellerName} (${car.sellerLocation})
Compare its price against my Car Vault balance (Day ${state.vaultDay}/365) and give me a pre-purchase inspection checklist for this exact gearbox and engine.`,
      });
    });

  // 4. V03: Personal Car Vault Pot (£3,000 Target)
  const carBalance = state.carVaultBalance ?? (state.pots['Car Vault (Active in Jan)'] || 0);
  const carTarget = state.carVaultTarget || 3000;
  const carPct = Math.min(100, (carBalance / carTarget) * 100);
  entries.push({
    id: 'v03-vault-status',
    vector: 'V03',
    vectorLabel: 'V03 · Personal Car Vault',
    typeLabel: 'Personal Savings Pot Ledger',
    timestamp: state.carVaultExcluded ? 'PAUSED' : `£${state.carVaultPersonalWeekly ?? 35}/wk Personal`,
    title: `Personal Car Vault — £${carBalance.toLocaleString()} / £${carTarget.toLocaleString()} (${carPct.toFixed(1)}%)`,
    summary: `Target: £${carTarget.toLocaleString()} outright cash car · Funded 100% from Personal Account (0% Joint) · Status: ${state.carVaultExcluded ? 'Excluded/Paused from personal bills' : 'Active in personal outgoings'}.`,
    statusBadge: carBalance >= carTarget ? 'VAULT 100% SECURED ✓' : (state.carVaultExcluded ? 'PAUSED' : 'ACTIVE IN PERSONAL'),
    aiExaminePrompt: `Examine Vector 03 (Personal Car Vault Pot) in detail: Current Balance £${carBalance.toLocaleString()} / £${carTarget.toLocaleString()} (${carPct.toFixed(1)}%), funded 100% from personal account money. Analyze pacing to complete the £3,000 outright cash car purchase with zero debt before property viewings.`,
  });

  // 5. V04: Shift Nutrition & Meal Logs (every single meal log + daily nutrition gate log)
  (state.mealLogs || []).forEach((meal) => {
    entries.push({
      id: `v04-meal-${meal.id}`,
      vector: 'V04',
      vectorLabel: 'V04 · Shift Nutrition & Meals',
      typeLabel: `Meal Log (${meal.dayType === 'shift-day' ? 'Night Shift' : 'Day Off'} · ${meal.category || 'general'})`,
      timestamp: meal.date,
      title: meal.entry,
      summary: `Tags: ${(meal.macroTags || []).join(', ') || 'Standard Nutrition Log'} · Hydration Today: ${(state.waterGlasses * 0.25).toFixed(2)}L (${state.waterGlasses}/10 glasses).`,
      statusBadge: meal.dayType === 'shift-day' ? 'SHIFT FUEL' : 'DAY-OFF MEAL',
      aiExaminePrompt: `Perform a granular nutritional & circadian shift analysis on this specific logged meal entry:
• Entry: "${meal.entry}"
• Logged At: ${meal.date} (${meal.dayType === 'shift-day' ? '01:00–11:30 AM Night Shift Day' : 'Recovery Day Off'}, Category: ${meal.category || 'general'})
• Macro Tags: ${(meal.macroTags || []).join(', ') || 'None'}
Evaluate protein density, glycemic stability during manual warehouse work, sleep recovery impact for my 14:00–20:30 sleep window, and zero-takeaway adherence.`,
    });
  });

  (state.dailyNutritionLogs || []).forEach((dnl) => {
    entries.push({
      id: `v04-dnl-${dnl.id}`,
      vector: 'V04',
      vectorLabel: 'V04 · Shift Nutrition Gates',
      typeLabel: 'Daily 3-Gate Nutrition Record',
      timestamp: dnl.dateLabel,
      title: `Nutrition Gates (${dnl.dayType === 'shift-day' ? 'Shift Day' : 'Day Off'}): Gate 1 ${dnl.m1 ? '✓' : '✗'} · Gate 2 ${dnl.m2 ? '✓' : '✗'} · Gate 3 ${dnl.m3 ? '✓' : '✗'}`,
      summary: `Water: ${dnl.waterGlasses} glasses (${(dnl.waterGlasses * 0.25).toFixed(2)}L) · Notes: ${dnl.notes || 'None'}`,
      statusBadge: dnl.m1 && dnl.m2 && dnl.m3 ? '3/3 GATES SEALED ✓' : 'PARTIAL GATES',
      aiExaminePrompt: `Examine this Daily Nutrition Gate Log for ${dnl.dateLabel} (${dnl.dayType}): Gate 1=${dnl.m1}, Gate 2=${dnl.m2}, Gate 3=${dnl.m3}, Water=${dnl.waterGlasses} glasses (${(dnl.waterGlasses * 0.25).toFixed(2)}L). Notes: "${dnl.notes || ''}". Identify any hydration or meal timing vulnerabilities and how to lock 100% gate compliance.`,
    });
  });

  // 6. V05: Conditioning, Micro-Workouts, Workout History, Steps & VILPA
  (state.microWorkouts || []).forEach((mw) => {
    entries.push({
      id: `v05-mw-${mw.id}`,
      vector: 'V05',
      vectorLabel: 'V05 · Conditioning & VILPA',
      typeLabel: `Micro-Workout (${mw.category.toUpperCase()})`,
      timestamp: mw.dateFormatted,
      title: `${mw.name} (${mw.durationMinutes} mins · ${mw.calories} kcal)`,
      summary: `${mw.sets ? `${mw.sets} sets × ${mw.reps || 0} reps` : ''} ${mw.weightKg ? `@ ${mw.weightKg}kg` : ''} · ${mw.notes || 'Completed'}`,
      statusBadge: `${mw.calories} KCAL`,
      aiExaminePrompt: `Examine this logged Micro-Workout entry in detail: "${mw.name}" (Category: ${mw.category}, Duration: ${mw.durationMinutes} mins, Sets/Reps: ${mw.sets || 1}x${mw.reps || 1}, Weight: ${mw.weightKg || 0}kg, Calories: ${mw.calories} kcal, Date: ${mw.dateFormatted}, Notes: "${mw.notes || ''}"). Analyze how this supports spinal decompression, warehouse stamina, and cardiovascular longevity alongside ${state.vilpaCount} VILPA flights.`,
    });
  });

  (state.workoutHistory || []).forEach((wh) => {
    entries.push({
      id: `v05-wh-${wh.id}`,
      vector: 'V05',
      vectorLabel: 'V05 · Conditioning Protocol',
      typeLabel: 'Conditioning Session Log',
      timestamp: wh.date,
      title: wh.protocols,
      summary: `${wh.calories} kcal burned · ${wh.fat}g oxidized · ${wh.hours} hrs`,
      statusBadge: 'SESSION SEALED ✓',
      aiExaminePrompt: `Examine Conditioning Session Log "${wh.protocols}" on ${wh.date} (${wh.calories} kcal, ${wh.fat}g fat oxidized, ${wh.hours} hrs). Provide recovery and progressive overload feedback.`,
    });
  });

  (state.stepHistory || []).forEach((sh) => {
    entries.push({
      id: `v05-step-${sh.id}`,
      vector: 'V05',
      vectorLabel: 'V05 · Step & Gait Telemetry',
      typeLabel: 'Daily Pedometer & Gait Log',
      timestamp: sh.dateKey,
      title: `${sh.totalSteps.toLocaleString()} Total Steps (${sh.distanceKm} km · ${sh.caloriesBurned} kcal)`,
      summary: `Walking: ${sh.walkingSteps.toLocaleString()} · Brisk: ${sh.briskSteps.toLocaleString()} · Running: ${sh.runningSteps.toLocaleString()}`,
      statusBadge: `${sh.totalSteps.toLocaleString()} STEPS`,
      aiExaminePrompt: `Examine my Step & Gait Telemetry log for ${sh.dateKey}: ${sh.totalSteps.toLocaleString()} total steps (${sh.walkingSteps.toLocaleString()} walking, ${sh.briskSteps.toLocaleString()} brisk, ${sh.runningSteps.toLocaleString()} running, ${sh.distanceKm} km, ${sh.caloriesBurned} kcal). Assess lower-body fatigue vs warehouse shift output.`,
    });
  });

  // 7. V06: Finance, Pots, Monzo Flex & Pension History
  entries.push({
    id: 'v06-monzo-flex',
    vector: 'V06',
    vectorLabel: 'V06 · Finance, Pots & Debt',
    typeLabel: 'Debt Burndown & Pots Snapshot',
    timestamp: state.monzoFlexLastClearedDate || 'Current Cycle',
    title: `Monzo Flex (£600): ${state.monzoFlexClearedThisMonth ? 'CLEARED THIS MONTH ✓' : 'ACTIVE TARGET'} · Pots Total: £${Object.values(state.pots).reduce((a, b) => a + b, 0)}/wk`,
    summary: `Active Pots: ${Object.entries(state.pots)
      .map(([k, v]) => `${k}: £${v}/wk`)
      .join(' · ')}`,
    statusBadge: state.monzoFlexClearedThisMonth ? 'MONZO CLEARED ✓' : 'DEBT FOCUS',
    aiExaminePrompt: `Perform a forensic audit of Vector 06 (Financial Engine, Pots & Debt):
• Monzo Flex (£600): ${state.monzoFlexClearedThisMonth ? 'Cleared' : 'Pending'}
• Weekly Pots: ${JSON.stringify(state.pots)}
• Joint Bills: ${JSON.stringify(state.jointBills)}
• Personal Bills: ${JSON.stringify(state.personalBills)}
Verify proportional split accuracy, stage pot gating, and maximum weekly surplus into the £25k House Deposit.`,
  });

  (state.pension?.history || []).forEach((ph) => {
    entries.push({
      id: `v06-pension-${ph.id}`,
      vector: 'V06',
      vectorLabel: 'V06 · Pension & S&S ISA',
      typeLabel: 'Long-Term Wealth Ledger Entry',
      timestamp: ph.date,
      title: `Combined Nest Egg: £${ph.totalCombined.toLocaleString()} (ISA: £${ph.stocksIsaBalance.toLocaleString()} + Workplace: £${ph.workplacePensionBalance.toLocaleString()})`,
      summary: ph.notes || 'Monthly S&S ISA & Workplace Pension valuation recorded.',
      statusBadge: `£${ph.totalCombined.toLocaleString()}`,
      aiExaminePrompt: `Examine this Pension & ISA Ledger Entry from ${ph.date}: S&S ISA £${ph.stocksIsaBalance.toLocaleString()}, Workplace Pension £${ph.workplacePensionBalance.toLocaleString()}, Combined £${ph.totalCombined.toLocaleString()}. Notes: "${ph.notes || ''}". Project compounding trajectory to Age ${state.pension.targetRetirementAge || 63} and evaluate Phase 1 vs Phase 2 supercharge timing.`,
    });
  });

  // 8. REPORTS & DAILY WINS: Every Weekly Reflection Report & Daily Goal Progress Log
  (state.reflectionReports || []).forEach((rep) => {
    entries.push({
      id: `rep-${rep.id}`,
      vector: 'REPORTS',
      vectorLabel: 'REPORTS · 5-Pillar Reflection',
      typeLabel: `${rep.reportType === 'daily' ? 'Daily' : 'Weekly'} 5-Pillar Report`,
      timestamp: rep.date,
      title: `${rep.tag} (Energy ${rep.energyLevel ?? 8}/10 · Stress ${rep.stressLevel ?? 3}/10)`,
      summary: `Wealth: ${rep.wealth} | Health: ${rep.health} | Driving: ${rep.driving} | Emotions: ${rep.emotions} | Upkeep: ${rep.upkeep}`,
      statusBadge: rep.analyzedByCoach ? 'AI ANALYZED ✓' : 'REPORT LOGGED',
      aiExaminePrompt: `Perform a comprehensive 5-vector executive examination on Report [${rep.tag}] (${rep.date}):
1. Wealth & Capital: ${rep.wealth}
2. Shift Physiology & Nutrition: ${rep.health}
3. Driving & Mobility: ${rep.driving}
4. Emotional Battery (Energy ${rep.energyLevel ?? 8}/10, Stress ${rep.stressLevel ?? 3}/10): ${rep.emotions}
5. Life Upkeep & Errands: ${rep.upkeep}
Identify cross-vector patterns, fatigue risks, and 3 concrete directives.`,
    });
  });

  (state.dailyProgressLogs || []).forEach((dp) => {
    entries.push({
      id: `dp-${dp.id}`,
      vector: 'REPORTS',
      vectorLabel: 'REPORTS · Daily Wins Log',
      typeLabel: `Daily Win (${dp.dayType === 'shift-day' ? 'Shift Day' : 'Day Off'})`,
      timestamp: dp.date,
      title: dp.wins,
      summary: `Vectors Advanced: ${(dp.goalsAdvanced || []).join(', ')} · Energy: ${dp.energy}/10 · Notes: ${dp.notes || 'None'}`,
      statusBadge: `ENERGY ${dp.energy}/10`,
      aiExaminePrompt: `Examine this Daily Win & Progress Log from ${dp.date}:
• Wins: "${dp.wins}"
• Vectors Advanced: ${(dp.goalsAdvanced || []).join(', ')}
• Energy Level: ${dp.energy}/10 (${dp.dayType || 'shift-day'})
• Notes: "${dp.notes || 'None'}"
Assess momentum across the 6 vectors and recommend what to prioritize next.`,
    });
  });

  // 9. AUDITS: Every Master Weekly Audit History Entry
  (state.auditHistory || []).forEach((aud) => {
    entries.push({
      id: `aud-${aud.id}`,
      vector: 'AUDIT',
      vectorLabel: 'AUDIT · Master Weekly Ledger',
      typeLabel: 'Sealed Master Audit',
      timestamp: aud.date,
      title: `${aud.status} (${aud.verifiedCount ?? 12} Checkpoints Verified)`,
      summary: aud.reflection,
      statusBadge: 'AUDIT LOCKED ✓',
      aiExaminePrompt: `Perform a deep compliance & governance review of Master Audit [${aud.date}]: Status "${aud.status}", Verified Checkpoints: ${aud.verifiedCount ?? 12}, Executive Reflection: "${aud.reflection}". Cross-check against my active stage milestones and highlight any blind spots.`,
    });
  });

  // 10. TASKS: Every Completed & Active Scheduled Task / Alarm
  (state.scheduledTasks || []).forEach((task) => {
    entries.push({
      id: `task-${task.id}`,
      vector: 'TASKS',
      vectorLabel: 'TASKS · Scheduled & Completed',
      typeLabel: `${task.cadence.toUpperCase()} Task (${task.dayScope})`,
      timestamp: task.completed
        ? `COMPLETED ${task.completedAt ? new Date(task.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '✓'}`
        : `DUE ${task.dueTime}`,
      title: task.title,
      summary: `${task.description} ${task.aiReasoning ? `· AI Reasoning: ${task.aiReasoning}` : ''}`,
      statusBadge: task.completed ? 'COMPLETED ✓' : `PENDING (${task.dueTime})`,
      aiExaminePrompt: `Examine this scheduled task [${task.completed ? 'COMPLETED' : 'PENDING'}]: "${task.title}" (${task.cadence}, ${task.dayScope}, Due: ${task.dueTime}). Description: "${task.description}". Evaluate how completing this task reinforces my shift routine and 6 life vectors, and give me an execution checklist for it.`,
    });
  });

  return entries;
}
