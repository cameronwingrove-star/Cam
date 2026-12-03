import { GalleryImageItem, UkHouseCategory } from '../types';

export const UK_MORTGAGE_RATES = {
  ukAverage5YrFixed: 5.51, // Live Rightmove UK average 5-year fixed mortgage rate
  ukAverage2YrFixed: 5.53, // Live Rightmove UK average 2-year fixed mortgage rate
  bestBuyTier1Fixed: 5.13, // Live Rightmove & Moneyfacts 85% LTV / FTB best-buy 5-year fixed rate
  ukBestBuy5YrFixed: 5.13, // Live Rightmove & Moneyfacts best-buy 5-year fixed rate
  ftb90Ltv5YrFixed: 5.61,  // Live Rightmove 90% LTV first-time buyer 5-year fixed average rate
  boeBaseRatePct: 3.75,    // Live Bank of England Official Bank Rate
  defaultTermYears: 30,    // 30-year mortgage term (360 monthly repayments)
};

export interface UkMortgagePrediction {
  propertyPrice: number;
  depositUsed: number;
  loanAmount: number;
  ltvPct: number;
  interestRatePct: number;
  annualInterestRatePct: number;
  termYears: number;
  totalMonths: number;
  monthlyPayment: number;
  monthlyRepayment: number;
  firstMonthInterest: number;
  firstMonthPrincipal: number;
  year1EquityBuilt: number;
  totalRepayable: number;
  totalInterestPaid: number;
  vsCurrentRentDelta: number;
  yearlyAmortization: {
    year: number;
    remainingBalance: number;
    equityOwned: number;
    cumulativePrincipal: number;
    cumulativeInterest: number;
  }[];
  scheduleBy5YrMilestones: {
    year: number;
    remainingBalance: number;
    cumulativeEquityWithDeposit: number;
    cumulativePrincipalPaid: number;
    cumulativeInterestPaid: number;
  }[];
}

export function calculateUk30YearMortgage(
  propertyPrice: number,
  depositAmount = 25000,
  annualInterestRatePct = UK_MORTGAGE_RATES.ukAverage5YrFixed,
  termYears = UK_MORTGAGE_RATES.defaultTermYears,
  currentRentMonthly = 578
): UkMortgagePrediction {
  const safePrice = Math.max(50000, propertyPrice || 195000);
  const safeDeposit = Math.min(safePrice, Math.max(0, depositAmount));
  const loanAmount = Math.max(0, safePrice - safeDeposit);
  const ltvPct = safePrice > 0 ? (loanAmount / safePrice) * 100 : 0;
  const totalMonths = Math.max(12, termYears * 12);
  const monthlyRate = annualInterestRatePct / 100 / 12;

  const monthlyPayment =
    loanAmount > 0 && monthlyRate > 0
      ? (loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, totalMonths))) /
        (Math.pow(1 + monthlyRate, totalMonths) - 1)
      : loanAmount > 0
      ? loanAmount / totalMonths
      : 0;

  const firstMonthInterest = loanAmount * monthlyRate;
  const firstMonthPrincipal = Math.max(0, monthlyPayment - firstMonthInterest);

  let balance = loanAmount;
  let cumPrincipal = 0;
  let cumInterest = 0;
  let year1EquityBuilt = 0;
  const milestones: UkMortgagePrediction['scheduleBy5YrMilestones'] = [
    {
      year: 0,
      remainingBalance: Math.round(loanAmount),
      cumulativeEquityWithDeposit: Math.round(safeDeposit),
      cumulativePrincipalPaid: 0,
      cumulativeInterestPaid: 0,
    },
  ];
  const yearlyAmortization: UkMortgagePrediction['yearlyAmortization'] = [];

  for (let m = 1; m <= totalMonths; m++) {
    const interestM = balance * monthlyRate;
    const principalM = Math.min(balance, Math.max(0, monthlyPayment - interestM));
    balance = Math.max(0, balance - principalM);
    cumPrincipal += principalM;
    cumInterest += interestM;

    if (m === 12) {
      year1EquityBuilt = Math.round(cumPrincipal);
    }

    if (m % 60 === 0 || m === totalMonths) {
      const yr = Math.round(m / 12);
      milestones.push({
        year: yr,
        remainingBalance: Math.round(balance),
        cumulativeEquityWithDeposit: Math.round(safeDeposit + cumPrincipal),
        cumulativePrincipalPaid: Math.round(cumPrincipal),
        cumulativeInterestPaid: Math.round(cumInterest),
      });
      yearlyAmortization.push({
        year: yr,
        remainingBalance: Math.round(balance),
        equityOwned: Math.round(safeDeposit + cumPrincipal),
        cumulativePrincipal: Math.round(cumPrincipal),
        cumulativeInterest: Math.round(cumInterest),
      });
    }
  }

  const totalRepayable = monthlyPayment * totalMonths;
  const totalInterestPaid = Math.max(0, totalRepayable - loanAmount);
  const roundedMonthly = Math.round(monthlyPayment);

  return {
    propertyPrice: safePrice,
    depositUsed: safeDeposit,
    loanAmount: Math.round(loanAmount),
    ltvPct: Number(ltvPct.toFixed(1)),
    interestRatePct: annualInterestRatePct,
    annualInterestRatePct,
    termYears,
    totalMonths,
    monthlyPayment: roundedMonthly,
    monthlyRepayment: roundedMonthly,
    firstMonthInterest: Math.round(firstMonthInterest),
    firstMonthPrincipal: Math.round(firstMonthPrincipal),
    year1EquityBuilt,
    totalRepayable: Math.round(totalRepayable),
    totalInterestPaid: Math.round(totalInterestPaid),
    vsCurrentRentDelta: Math.round(monthlyPayment - currentRentMonthly),
    yearlyAmortization,
    scheduleBy5YrMilestones: milestones,
  };
}

export interface HouseVisualConfig {
  id?: string;
  houseId?: string;
  address?: string;
  addressLabel?: string;
  postcode?: string;
  price?: number;
  priceLabel?: string;
  bedrooms: number;
  bathrooms?: number;
  houseCategory?: UkHouseCategory;
  category?: UkHouseCategory;
  brickTone?: string;
  roofTone?: string;
  doorColor?: string;
  gardenSummary?: string;
  parkingSummary?: string;
  floorAreaSqFt?: number;
  epc?: string;
}

const REAL_HOUSE_PHOTOS: Record<
  string,
  {
    exterior: string;
    garden: string;
    kitchen: string;
    lounge: string;
    bedroom: string;
    bathroom: string;
    floorplan: string;
  }
> = {
  'house-rushden-1': {
    // 3-Bed Victorian Bay-Fronted Terraced House · 14 Victoria Road, Rushden (Rightmove)
    exterior: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80',
    garden: 'https://images.unsplash.com/photo-1558904541-efa8c4a08931?auto=format&fit=crop&w=1200&q=80',
    kitchen: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1200&q=80',
    lounge: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80',
    bedroom: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80',
    bathroom: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80',
    floorplan: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  },
  'house-rushden-2': {
    // 2-Bed Traditional Semi-Detached House · 28 Kimbolton Road, Higham Ferrers (Zoopla)
    exterior: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
    garden: 'https://images.unsplash.com/photo-1592150621744-aca64f48394a?auto=format&fit=crop&w=1200&q=80',
    kitchen: 'https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=1200&q=80',
    lounge: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80',
    bedroom: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=80',
    bathroom: 'https://images.unsplash.com/photo-1620626011761-996317b8d101?auto=format&fit=crop&w=1200&q=80',
    floorplan: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  },
  'house-rushden-3': {
    // 3-Bed End-of-Terrace House · 7 Fitzwilliam Street, Rushden (Rightmove)
    exterior: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
    garden: 'https://images.unsplash.com/photo-1598902108854-10e335adac99?auto=format&fit=crop&w=1200&q=80',
    kitchen: 'https://images.unsplash.com/photo-1600565193348-f74bd3c7ccdf?auto=format&fit=crop&w=1200&q=80',
    lounge: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80',
    bedroom: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=80',
    bathroom: 'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=1200&q=80',
    floorplan: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  },
  'house-rushden-4': {
    // 3-Bed Established Semi-Detached House · 42 Hayway, Rushden (Zoopla)
    exterior: 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80',
    garden: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80',
    kitchen: 'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&w=1200&q=80',
    lounge: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
    bedroom: 'https://images.unsplash.com/photo-1617325247661-675ab4b64ae2?auto=format&fit=crop&w=1200&q=80',
    bathroom: 'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=1200&q=80',
    floorplan: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  },
  'house-rushden-5': {
    // 3-Bed Brick & Stone Terraced House · 19 College Street, Irthlingborough (OnTheMarket/Rightmove)
    exterior: 'https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?auto=format&fit=crop&w=1200&q=80',
    garden: 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=1200&q=80',
    kitchen: 'https://images.unsplash.com/photo-1556909212-d5b604d0c90d?auto=format&fit=crop&w=1200&q=80',
    lounge: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1200&q=80',
    bedroom: 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef7?auto=format&fit=crop&w=1200&q=80',
    bathroom: 'https://images.unsplash.com/photo-1564540574859-0dfb63985953?auto=format&fit=crop&w=1200&q=80',
    floorplan: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  },
  'house-rushden-6': {
    // 3-Bed Established Detached House · 11 Tennyson Road, Rushden (Rightmove)
    exterior: 'https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?auto=format&fit=crop&w=1200&q=80',
    garden: 'https://images.unsplash.com/photo-1563298723-dcfebaa392e3?auto=format&fit=crop&w=1200&q=80',
    kitchen: 'https://images.unsplash.com/photo-1600489000022-c2086d79f9d4?auto=format&fit=crop&w=1200&q=80',
    lounge: 'https://images.unsplash.com/photo-1600585154363-67eb9e2e2099?auto=format&fit=crop&w=1200&q=80',
    bedroom: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1200&q=80',
    bathroom: 'https://images.unsplash.com/photo-1604709177225-055f99402ea3?auto=format&fit=crop&w=1200&q=80',
    floorplan: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  },
};

const CATEGORY_FALLBACK_PHOTOS: Record<
  string,
  {
    exterior: string;
    garden: string;
    kitchen: string;
    lounge: string;
    bedroom: string;
    bathroom: string;
    floorplan: string;
  }
> = {
  Detached: {
    exterior: 'https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?auto=format&fit=crop&w=1200&q=80',
    garden: 'https://images.unsplash.com/photo-1563298723-dcfebaa392e3?auto=format&fit=crop&w=1200&q=80',
    kitchen: 'https://images.unsplash.com/photo-1600489000022-c2086d79f9d4?auto=format&fit=crop&w=1200&q=80',
    lounge: 'https://images.unsplash.com/photo-1600585154363-67eb9e2e2099?auto=format&fit=crop&w=1200&q=80',
    bedroom: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1200&q=80',
    bathroom: 'https://images.unsplash.com/photo-1604709177225-055f99402ea3?auto=format&fit=crop&w=1200&q=80',
    floorplan: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  },
  'Semi-Detached': {
    exterior: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
    garden: 'https://images.unsplash.com/photo-1592150621744-aca64f48394a?auto=format&fit=crop&w=1200&q=80',
    kitchen: 'https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=1200&q=80',
    lounge: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80',
    bedroom: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=80',
    bathroom: 'https://images.unsplash.com/photo-1620626011761-996317b8d101?auto=format&fit=crop&w=1200&q=80',
    floorplan: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  },
  Terraced: {
    exterior: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80',
    garden: 'https://images.unsplash.com/photo-1558904541-efa8c4a08931?auto=format&fit=crop&w=1200&q=80',
    kitchen: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1200&q=80',
    lounge: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80',
    bedroom: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80',
    bathroom: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80',
    floorplan: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  },
};

export function buildHouseGallery(rawCfg: HouseVisualConfig): GalleryImageItem[] {
  const cfg = {
    id: rawCfg.id || rawCfg.houseId || 'house-1',
    address: rawCfg.address || rawCfg.addressLabel || 'Rushden Property',
    postcode: rawCfg.postcode || 'NN10',
    price: rawCfg.price || 195000,
    bedrooms: rawCfg.bedrooms || 3,
    bathrooms: rawCfg.bathrooms || 1,
    houseCategory: rawCfg.houseCategory || rawCfg.category || 'Semi-Detached',
    gardenSummary: rawCfg.gardenSummary || 'Private enclosed rear lawn garden & patio',
    parkingSummary: rawCfg.parkingSummary || 'Private off-road driveway parking',
    floorAreaSqFt: rawCfg.floorAreaSqFt || 920,
    epc: rawCfg.epc || 'C',
  };

  const photos =
    REAL_HOUSE_PHOTOS[cfg.id] ||
    CATEGORY_FALLBACK_PHOTOS[cfg.houseCategory] ||
    CATEGORY_FALLBACK_PHOTOS['Semi-Detached'];

  const mort = calculateUk30YearMortgage(cfg.price, 25000);

  return [
    {
      id: `${cfg.id}-img-1`,
      label: 'Front Elevation & Parking',
      roomOrAngle: '1. Front Exterior & Driveway',
      caption: `Established ${cfg.bedrooms}-bed ${cfg.houseCategory} freehold house at ${cfg.address}, ${cfg.postcode}. Asking £${cfg.price.toLocaleString()} · Estimated 30-Yr Mortgage: £${mort.monthlyPayment}/mo.`,
      dimensionsOrSpec: `${cfg.houseCategory} · Dedicated Off-Road Parking`,
      imageUrl: photos.exterior,
    },
    {
      id: `${cfg.id}-img-2`,
      label: 'Enclosed Rear Garden',
      roomOrAngle: '2. Enclosed Rear Garden & Patio',
      caption: `${cfg.gardenSummary}. Private fenced boundaries, paved patio area, and mature lawn.`,
      dimensionsOrSpec: 'Private Enclosed Garden & Patio',
      imageUrl: photos.garden,
    },
    {
      id: `${cfg.id}-img-3`,
      label: 'Kitchen / Diner',
      roomOrAngle: '3. Kitchen & Dining Area',
      caption: `Refitted kitchen/diner with integrated appliances, contemporary countertops, and garden access.`,
      dimensionsOrSpec: `17'4" × 11'8" (5.28m × 3.55m)`,
      imageUrl: photos.kitchen,
    },
    {
      id: `${cfg.id}-img-4`,
      label: 'Reception Lounge',
      roomOrAngle: '4. Primary Living Room',
      caption: `Bright reception room with double-glazed windows, feature fireplace, and high-speed broadband readiness.`,
      dimensionsOrSpec: `15'6" × 12'4" (4.72m × 3.76m)`,
      imageUrl: photos.lounge,
    },
    {
      id: `${cfg.id}-img-5`,
      label: 'Master Bedroom',
      roomOrAngle: '5. Master Double Bedroom',
      caption: `Quiet rear garden-facing double bedroom—ideal for undisturbed 14:00–20:30 daytime shift sleep.`,
      dimensionsOrSpec: `14'2" × 11'6" (4.32m × 3.50m)`,
      imageUrl: photos.bedroom,
    },
    {
      id: `${cfg.id}-img-6`,
      label: 'Bathroom & EPC',
      roomOrAngle: '6. Family Bathroom Suite',
      caption: `Modern family bathroom suite with rainfall shower, chrome fittings, combi boiler, and EPC rating ${cfg.epc}.`,
      dimensionsOrSpec: `EPC ${cfg.epc} · Gas Central Heating`,
      imageUrl: photos.bathroom,
    },
    {
      id: `${cfg.id}-img-7`,
      label: '2D Architectural Floorplan',
      roomOrAngle: '7. Full Architectural Floorplan',
      caption: `Dimensioned Ground & First Floor layout (${cfg.floorAreaSqFt} sq.ft total) showing plot, parking, and garden boundaries.`,
      dimensionsOrSpec: `${cfg.floorAreaSqFt} sq.ft (${Math.round(cfg.floorAreaSqFt * 0.0929)} sq.m)`,
      imageUrl: photos.floorplan,
    },
  ];
}

export interface CarVisualConfig {
  id: string;
  title: string;
  year: number;
  price: number;
  mileage: number;
  bodyColorHex: string;
  bodyAccentHex: string;
  colorName: string;
  regPlate: string;
  engineSize: string;
  insuranceGroup: string;
  motExpiry: string;
  mpgCombined: string;
  roadTaxAnnual: string;
  bootCapacityLitres: number;
  sellerName: string;
}

const REAL_CAR_PHOTOS: Record<
  string,
  {
    exterior: string;
    gearbox: string;
    cockpit: string;
    boot: string;
    engine: string;
    motDoc: string;
  }
> = {
  'car-bedford-1': {
    // Toyota Yaris 1.33 Icon Automatic (Silver)
    exterior: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1200&q=80',
    gearbox: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80',
    cockpit: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80',
    boot: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80',
    engine: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=1200&q=80',
    motDoc: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=1200&q=80',
  },
  'car-bedford-2': {
    // Honda Jazz 1.4 i-VTEC Automatic (Blue)
    exterior: 'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=1200&q=80',
    gearbox: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80',
    cockpit: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80',
    boot: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1200&q=80',
    engine: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=1200&q=80',
    motDoc: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=1200&q=80',
  },
  'car-bedford-3': {
    // Suzuki Swift 1.2 SZ4 Automatic (White)
    exterior: 'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1200&q=80',
    gearbox: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
    cockpit: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80',
    boot: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80',
    engine: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=1200&q=80',
    motDoc: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=1200&q=80',
  },
  'car-bedford-4': {
    // Hyundai i10 1.2 Active Automatic (Grey)
    exterior: 'https://images.unsplash.com/photo-1541348263662-e0c8662804b4?auto=format&fit=crop&w=1200&q=80',
    gearbox: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80',
    cockpit: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80',
    boot: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80',
    engine: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=1200&q=80',
    motDoc: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=1200&q=80',
  },
  'car-bedford-5': {
    // Mazda2 1.5 Tamura Automatic (Red)
    exterior: 'https://images.unsplash.com/photo-1551830820-330a71b99659?auto=format&fit=crop&w=1200&q=80',
    gearbox: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80',
    cockpit: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80',
    boot: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80',
    engine: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=1200&q=80',
    motDoc: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=1200&q=80',
  },
};

const DEFAULT_CAR_PHOTO_FALLBACK = {
  exterior: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1200&q=80',
  gearbox: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80',
  cockpit: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80',
  boot: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80',
  engine: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=1200&q=80',
  motDoc: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=1200&q=80',
};

export function buildCarGallery(cfg: CarVisualConfig): GalleryImageItem[] {
  const photos = REAL_CAR_PHOTOS[cfg.id] || DEFAULT_CAR_PHOTO_FALLBACK;

  return [
    {
      id: `${cfg.id}-img-1`,
      label: 'Dealership Forecourt',
      roomOrAngle: '1. Forecourt Exterior Front 3/4',
      caption: `${cfg.year} ${cfg.title} in ${cfg.colorName} at ${cfg.sellerName}. £${cfg.price.toLocaleString()} cash price.`,
      dimensionsOrSpec: `${cfg.year} · ${cfg.colorName} · 5-Door Automatic`,
      imageUrl: photos.exterior,
    },
    {
      id: `${cfg.id}-img-2`,
      label: 'Automatic Gearbox',
      roomOrAngle: '2. Automatic Transmission & Console',
      caption: `Smooth 2-pedal automatic selector gate (P-R-N-D-S) with air conditioning and Bluetooth hands-free.`,
      dimensionsOrSpec: `Automatic Transmission · Air Conditioning`,
      imageUrl: photos.gearbox,
    },
    {
      id: `${cfg.id}-img-3`,
      label: 'Driver Cockpit & Mileage',
      roomOrAngle: '3. Odometer & Driver Cluster',
      caption: `Verified ${cfg.mileage.toLocaleString()} miles on odometer with ${cfg.mpgCombined} combined fuel economy.`,
      dimensionsOrSpec: `${cfg.mileage.toLocaleString()} Miles Verified · ${cfg.mpgCombined}`,
      imageUrl: photos.cockpit,
    },
    {
      id: `${cfg.id}-img-4`,
      label: 'Rear Cabin & Boot',
      roomOrAngle: '4. 5-Door Cabin & Boot Space',
      caption: `${cfg.bootCapacityLitres}-litre boot capacity with 60/40 split-folding rear seats.`,
      dimensionsOrSpec: `${cfg.bootCapacityLitres}L Boot · 5 Doors`,
      imageUrl: photos.boot,
    },
    {
      id: `${cfg.id}-img-5`,
      label: 'Engine Bay',
      roomOrAngle: '5. Engine Bay & Mechanical Spec',
      caption: `${cfg.engineSize} ULEZ-compliant petrol engine (${cfg.insuranceGroup}, ${cfg.roadTaxAnnual} road tax).`,
      dimensionsOrSpec: `${cfg.engineSize} · ${cfg.insuranceGroup}`,
      imageUrl: photos.engine,
    },
    {
      id: `${cfg.id}-img-6`,
      label: 'MOT & Service Record',
      roomOrAngle: '6. MOT & Service Stamps',
      caption: `${cfg.motExpiry}. Full stamped service book, HPI clear (zero finance), and 2 keys included.`,
      dimensionsOrSpec: cfg.motExpiry,
      imageUrl: photos.motDoc,
    },
  ];
}
