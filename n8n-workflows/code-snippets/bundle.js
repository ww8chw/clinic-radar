// AUTO-GENERATED, DO NOT EDIT — paste into n8n Code node

// Source: scripts/bundle-for-n8n.js. Regenerate with: node scripts/bundle-for-n8n.js



// === calculators/competition ===
const NEW_CLINIC_DISCOUNT = 0.7;  // spec §6.3
function competitorStrength(c) {
  const nhi = (c.quarterlyNhiClaim ?? 0) * 0.6;
  const google = ((c.googleRating ?? 0) * (c.googleReviewCount ?? 0)) * 0.4;
  return nhi + google;
}

function median(nums) {
  if (nums.length === 0) return 0;
  const s = [...nums].sort((a,b) => a-b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid-1] + s[mid]) / 2;
}
function expectedMarketShare(competitors) {
  if (competitors.length === 0) {
    return { share: 1, medianStrength: 0, totalStrength: 0, ownStrength: 0 };
  }
  const strengths = competitors.map(competitorStrength);
  const med = median(strengths);
  const own = med * NEW_CLINIC_DISCOUNT;
  const total = strengths.reduce((a,b) => a+b, 0);
  const share = own / (total + own);
  return { share, medianStrength: med, totalStrength: total, ownStrength: own };
}


// === calculators/constants ===
// src/calculators/constants.js
// 資料來源：健保署統計年報、衛福部統計處（年度均值）
const ANNUAL_VISIT_RATE = {
  family_medicine: 2.4,    // 家醫科 每人年就醫次數
  obstetrics: 0.8,         // 婦產科 每 20-44 歲女性年就醫次數
  psychiatry: 0.35,        // 精神科 每 18+ 年就醫次數
  health_screening: 0.12,  // 高端健檢 每 35-65 歲 + 高所得族群年滲透率
};
const POSTPARTUM_FOLLOWUP = 6;  // 每名新生兒的產後追蹤次數
const HIGH_INCOME_RATIO_DEFAULT = 0.25;  // 高所得占比（家庭收支調查校準後可覆蓋）
const AVG_NHI_CLAIM_PER_VISIT = {
  family_medicine: 420,
  obstetrics: 680,
  psychiatry: 950,
  health_screening: 0,   // 自費，無健保
};
const SELF_PAY_DEFAULTS = {
  family_medicine: { ratio: 0.20, price: 1500 },
  obstetrics:      { ratio: 0.30, price: 2500 },
  health_screening:{ ratio: 1.00, price: 15000 },
  psychiatry:      { ratio: 0.40, price: 2000 },
};


// === calculators/geo ===
const R = 6371; // 地球半徑 km
function haversineKm(a, b) {
  const toRad = d => d * Math.PI / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat/2)**2 + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLng/2)**2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function withinRadius(center, points, radiusKm) {
  return points
    .map(p => ({ ...p, distanceKm: haversineKm(center, p) }))
    .filter(p => p.distanceKm <= radiusKm);
}


// === calculators/revenue ===
function quarterlyRevenue(specialty, { patients, selfPayRatio, selfPayPrice }) {
  const nhiPerVisit = AVG_NHI_CLAIM_PER_VISIT[specialty] ?? 0;
  const defaults = SELF_PAY_DEFAULTS[specialty] ?? { ratio: 0, price: 0 };
  const ratio = selfPayRatio ?? defaults.ratio;
  const price = selfPayPrice ?? defaults.price;

  const nhi = patients * nhiPerVisit;
  const selfPay = patients * ratio * price;
  return { nhi, selfPay, total: nhi + selfPay };
}


// === calculators/score ===
const WEIGHTS = {
  tamNormalized: 0.35,
  competitionSaturation: 0.25,   // 注意：實際分數 = 1 - 飽和度
  purchasingPower: 0.20,
  transitAccess: 0.10,
  trendMomentum: 0.10,
};

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
function fitScore(inputs) {
  const score =
    WEIGHTS.tamNormalized * clamp(inputs.tamNormalized, 0, 1)
    + WEIGHTS.competitionSaturation * clamp(1 - inputs.competitionSaturation, 0, 1)
    + WEIGHTS.purchasingPower * clamp(inputs.purchasingPower, 0, 1)
    + WEIGHTS.transitAccess * clamp(inputs.transitAccess, 0, 1)
    + WEIGHTS.trendMomentum * clamp(inputs.trendMomentum, 0, 1);
  return clamp(score * 100, 0, 100);
}
function lightFromScore(score) {
  if (score >= 70) return 'green';
  if (score >= 50) return 'yellow';
  return 'red';
}


// === calculators/tam ===
// src/calculators/tam.js

function sumPop(pop) {
  return Object.values(pop).reduce((a,b) => a+b, 0);
}
function quarterlyTam(specialty, input) {
  const {
    populationByAge,
    femalePopulationByAge,
    recentQuarterBirths,
    highIncomeRatio,
  } = input;

  switch (specialty) {
    case 'family_medicine':
      return sumPop(populationByAge) * ANNUAL_VISIT_RATE.family_medicine / 4;

    case 'obstetrics': {
      const women = femalePopulationByAge['20-44'] ?? 0;
      return women * ANNUAL_VISIT_RATE.obstetrics / 4
        + (recentQuarterBirths ?? 0) * POSTPARTUM_FOLLOWUP;
    }

    case 'psychiatry': {
      // 18+ approximated as 20+ since age buckets are 15-19/20-44/...; ~1-2% systematic underestimate
      const adults =
        (populationByAge['20-44'] ?? 0)
        + (populationByAge['45-64'] ?? 0)
        + (populationByAge['65+'] ?? 0);
      return adults * ANNUAL_VISIT_RATE.psychiatry / 4;
    }

    case 'health_screening': {
      // 35-65 用 45-64 全部 + 20-44 的 40%（近似 35-44）
      const target = (populationByAge['45-64'] ?? 0)
        + (populationByAge['20-44'] ?? 0) * 0.4;
      const ratio = highIncomeRatio ?? HIGH_INCOME_RATIO_DEFAULT;
      return target * ratio * ANNUAL_VISIT_RATE.health_screening / 4;
    }

    default:
      throw new Error(`Unknown specialty: ${specialty}`);
  }
}


// === scrapers/_quarter ===
// Shared quarter-tag helpers for monthly CSV scrapers.
// yearMonth format: "YYYYMM" (e.g. "202504").
// quarterTag format: "YYYYQn" (e.g. "2025Q2").
const Q_MONTHS = {
  Q1: ['01','02','03'],
  Q2: ['04','05','06'],
  Q3: ['07','08','09'],
  Q4: ['10','11','12'],
};
function isInQuarter(yearMonth, quarterTag) {
  const [year, q] = quarterTag.split('Q');
  const months = Q_MONTHS['Q' + q];
  if (!months) return false;
  return yearMonth.startsWith(year) && months.includes(yearMonth.slice(4));
}


// === scrapers/airport_mrt ===
function parseAirportMrt(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    yearMonth: r['年月'],
    station: r['站名'],
    entries: Number(r['進站人次']),
    exits: Number(r['出站人次']),
  }));
}
function quarterStationFlow(rows, station, quarterTag) {
  let entries = 0, exits = 0;
  for (const r of rows) {
    if (r.station === station && isInQuarter(r.yearMonth, quarterTag)) {
      entries += r.entries; exits += r.exits;
    }
  }
  return { entries, exits, total: entries + exits };
}


// === scrapers/dgbas_income ===
function parseDgbasIncome(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    year: Number(r['年度']),
    city: r['縣市'],
    avgHouseholdDisposable: Number(r['平均每戶可支配所得']),
    avgPerCapitaDisposable: Number(r['平均每人可支配所得']),
    medicalShareOfSpending: Number(r['醫療保健支出占比']),
  }));
}
function latestForCity(rows, city) {
  const filtered = rows.filter(r => r.city === city);
  if (filtered.length === 0) return null;
  return filtered.reduce((a, b) => (a.year > b.year ? a : b));
}


// === scrapers/elderly_facilities ===
function parseElderlyFacilities(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    name: r['機構名稱'],
    facilityType: r['機構類型'],
    city: r['縣市'],
    district: r['鄉鎮市區'],
    address: r['地址'],
    beds: Number(r['核定床數'] || 0),
    lat: Number(r['緯度']),
    lng: Number(r['經度']),
  }));
}
function totalBedsByDistrict(rows, district) {
  return rows
    .filter(r => r.district === district)
    .reduce((s, r) => s + r.beds, 0);
}


// === scrapers/google_places ===
function parseGooglePlaces(jsonText) {
  const data = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
  const places = data.places ?? data.results ?? [];
  return places.map(p => ({
    placeId: p.id ?? p.place_id,
    name: p.displayName?.text ?? p.name,
    address: p.formattedAddress ?? p.vicinity,
    lat: p.location?.latitude ?? p.geometry?.location?.lat,
    lng: p.location?.longitude ?? p.geometry?.location?.lng,
    rating: p.rating ?? null,
    reviewCount: p.userRatingCount ?? p.user_ratings_total ?? 0,
    types: p.types ?? [],
    primaryType: p.primaryType ?? null,
    businessStatus: p.businessStatus ?? 'OPERATIONAL',
  }));
}

function nameKey(s) {
  return (s || '').replace(/\s+/g,'').replace(/(診所|醫院|院區|院|診療所)$/,'');
}
function mergeWithNhi(places, nhiRows) {
  const nhiByName = {};
  for (const n of nhiRows) nhiByName[nameKey(n.name)] = n;
  return places.map(p => {
    const match = nhiByName[nameKey(p.name)];
    return {
      ...p,
      quarterlyNhiClaim: match?.quarterlyNhiClaim ?? 0,
      googleRating: p.rating,
      googleReviewCount: p.reviewCount,
    };
  });
}


// === scrapers/moe_schools ===
function parseMoeSchools(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    name: r['學校名稱'],
    level: r['等級別'],
    city: r['縣市'],
    district: r['鄉鎮市區'],
    address: r['地址'],
    lat: Number(r['緯度']),
    lng: Number(r['經度']),
  }));
}
function countByLevel(schools) {
  const out = {};
  for (const s of schools) out[s.level] = (out[s.level] ?? 0) + 1;
  return out;
}


// === scrapers/moea_hwa_ya ===
function parseMoeaHwaYa(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    company: r['廠商名稱'],
    park: r['進駐園區'],
    employees: Number(r['員工數'] || 0),
    industry: r['行業別'],
    address: r['地址'],
    lat: Number(r['緯度']),
    lng: Number(r['經度']),
  }));
}
function totalEmployees(rows) {
  return rows.reduce((s, r) => s + r.employees, 0);
}


// === scrapers/moi_population ===

const AGE_COLS = ['0-4歲','5-9歲','10-14歲','15-19歲','20-24歲','25-29歲','30-34歲','35-39歲','40-44歲','45-49歲','50-54歲','55-59歲','60-64歲','65-69歲','70-74歲','75-79歲','80-84歲','85-89歲','90-94歲','95-99歲','100歲以上'];
function parseMoiPopulation(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => {
    const ageColumns = {};
    for (const col of AGE_COLS) ageColumns[col] = Number(r[col] || 0);
    return {
      yearMonth: r['統計年月'],
      city: r['縣市'],
      district: r['鄉鎮市區'],
      village: r['村里'],
      households: Number(r['戶數']),
      population: Number(r['人口數']),
      ageColumns,
    };
  });
}

const BUCKETS = {
  '0-14':  ['0-4歲','5-9歲','10-14歲'],
  '15-19': ['15-19歲'],
  '20-44': ['20-24歲','25-29歲','30-34歲','35-39歲','40-44歲'],
  '45-64': ['45-49歲','50-54歲','55-59歲','60-64歲'],
  '65+':   ['65-69歲','70-74歲','75-79歲','80-84歲','85-89歲','90-94歲','95-99歲','100歲以上'],
};
function aggregateByAgeBuckets(row) {
  const out = {};
  for (const [bucket, cols] of Object.entries(BUCKETS)) {
    out[bucket] = cols.reduce((sum, c) => sum + (row.ageColumns[c] ?? 0), 0);
  }
  return out;
}


// === scrapers/moi_realestate ===
function parseMoiRealestate(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    quarterTag: r['交易年季'],
    city: r['縣市'],
    district: r['鄉鎮市區'],
    village: r['村里'],
    buildingType: r['建物型態'],
    totalPrice: Number(r['總價元']),
    unitPricePerSqm: Number(r['單價元平方公尺']),
    transferSqm: Number(r['建物移轉總面積平方公尺']),
    ageYears: Number(r['屋齡'] || 0),
  }));
}

function median(nums) {
  if (nums.length === 0) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function medianUnitPrice(rows, { village, quarterTag } = {}) {
  const filtered = rows.filter(r =>
    (village ? r.village === village : true) &&
    (quarterTag ? r.quarterTag === quarterTag : true));
  return median(filtered.map(r => r.unitPricePerSqm));
}


// === scrapers/mol_labor ===
function parseMolLabor(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    yearMonth: r['統計年月'],
    city: r['縣市'],
    district: r['鄉鎮市區'],
    insured: Number(r['投保人數']),
  }));
}
function latestInsured(rows, district) {
  const filtered = rows.filter(r => r.district === district);
  if (filtered.length === 0) return 0;
  const latest = filtered.reduce((a, b) => (a.yearMonth > b.yearMonth ? a : b));
  return latest.insured;
}


// === scrapers/nhi_claims ===
function parseNhiClaims(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    yearMonth: r['年月'],
    code: r['醫事機構代碼'],
    name: r['醫事機構名稱'],
    cases: Number(r['申報案件數']),
    monthlyClaimTwd: Number(r['申報點數']),
    approvedTwd: Number(r['核定點數']),
  }));
}
function aggregateQuarter(monthRows) {
  const map = {};
  for (const r of monthRows) {
    if (!map[r.code]) map[r.code] = { code: r.code, name: r.name, quarterlyNhiClaim: 0, cases: 0 };
    map[r.code].quarterlyNhiClaim += r.monthlyClaimTwd;
    map[r.code].cases += r.cases;
  }
  return map;
}


// === scrapers/nhi_facilities ===

const SPECIALTY_KEYWORDS = {
  family_medicine: ['家醫科','一般科'],
  obstetrics:      ['婦產科','婦科','產科'],
  psychiatry:      ['精神科','身心科'],
  health_screening:['健康檢查','預防保健'],
};
function parseNhiFacilities(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    code: r['醫事機構代碼'],
    name: r['醫事機構名稱'],
    facilityType: r['醫事機構種類'],
    address: r['地址'],
    phone: r['電話'],
    specialties: (r['診療科別'] || '').split(/[;,；、]/).map(s => s.trim()).filter(Boolean),
    lng: Number(r['經度']),
    lat: Number(r['緯度']),
  }));
}
function hasSpecialty(facility, specialty) {
  const keywords = SPECIALTY_KEYWORDS[specialty] || [];
  return facility.specialties.some(s => keywords.some(k => s.includes(k)));
}


// === scrapers/telecom ===
function parseTelecom(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    lng: Number(r['網格中心經度']),
    lat: Number(r['網格中心緯度']),
    dayType: r['日期類別'],
    hour: Number(r['小時']),
    ageBand: r['年齡層'],
    gender: r['性別'],
    count: Number(r['人次']),
  }));
}
function aggregateByRadius(rows, center, radiusKm) {
  const inside = rows.filter(r => haversineKm(center, { lat: r.lat, lng: r.lng }) <= radiusKm);
  let total = 0, weekday = 0, weekend = 0;
  for (const r of inside) {
    total += r.count;
    if (r.dayType === '平日') weekday += r.count;
    else if (r.dayType === '假日') weekend += r.count;
  }
  return { total, weekday, weekend };
}


// === scrapers/tycg_births ===
function parseTycgBirths(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    yearMonth: r['年月'],
    district: r['鄉鎮市區'],
    births: Number(r['出生人數']),
  }));
}
function quarterBirths(rows, district, quarterTag) {
  return rows
    .filter(r => r.district === district && isInQuarter(r.yearMonth, quarterTag))
    .reduce((s, r) => s + r.births, 0);
}


// === scrapers/tycg_invoice ===
function parseTycgInvoice(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    yearMonth: r['年月'],
    city: r['縣市'],
    district: r['鄉鎮市區'],
    businesses: Number(r['營業家數']),
    salesTwd: Number(r['銷售額']),
    invoiceCount: Number(r['電子發票開立張數']),
  }));
}
function quarterInvoiceTotals(rows, district, quarterTag) {
  const filtered = rows.filter(r => r.district === district && isInQuarter(r.yearMonth, quarterTag));
  let salesTwd = 0, invoiceCount = 0;
  let businesses = 0, sampledMonths = 0;
  for (const r of filtered) {
    salesTwd += r.salesTwd;
    invoiceCount += r.invoiceCount;
    businesses += r.businesses;
    sampledMonths += 1;
  }
  return {
    salesTwd,
    invoiceCount,
    avgMonthlyBusinesses: sampledMonths ? businesses / sampledMonths : 0,
  };
}


// === pipeline/derive ===


const RADII = {
  family_medicine: 1,
  obstetrics: 3,
  psychiatry: 3,
  health_screening: 10,
};
function competitorsFor(specialty, target, facilities) {
  const inRadius = withinRadius(target, facilities, RADII[specialty]);
  // facilities use 中文 specialty names; hasSpecialty maps EN key to keywords
  return inRadius.filter(f => hasSpecialty(f, specialty));
}
function aggregatePopulation(populationRows) {
  const sum = { '0-14':0,'15-19':0,'20-44':0,'45-64':0,'65+':0 };
  let female2044 = 0;
  for (const row of populationRows) {
    for (const k of Object.keys(sum)) sum[k] += row.ageBuckets[k] ?? 0;
    female2044 += row.femaleAge20_44 ?? 0;
  }
  return { populationByAge: sum, femalePopulationByAge: { '20-44': female2044 } };
}
const SPEC_RADII = RADII;


// === pipeline/run ===





const SPECIALTIES = ['family_medicine','obstetrics','psychiatry','health_screening'];

function normalize01(val, min, max) {
  if (max <= min) return 0;
  return Math.max(0, Math.min(1, (val - min) / (max - min)));
}
function runPipeline(inputs) {
  const { target, population, facilities, births2025Q2, highIncomeRatio, transit, previousQuarter } = inputs;
  const popAgg = aggregatePopulation(population);
  const specialties = {};

  for (const sp of SPECIALTIES) {
    const competitors = competitorsFor(sp, target, facilities);
    const tam = quarterlyTam(sp, {
      populationByAge: popAgg.populationByAge,
      femalePopulationByAge: popAgg.femalePopulationByAge,
      recentQuarterBirths: births2025Q2,
      highIncomeRatio,
    });
    const market = expectedMarketShare(competitors);
    const patients = tam * market.share;
    const revenue = quarterlyRevenue(sp, { patients });

    const competitionSaturation = Math.min(1, competitors.length / 10);
    const tamNormalized = normalize01(tam, 0, 5000);
    const purchasingPower = normalize01(highIncomeRatio, 0.10, 0.40);
    const transitAccess = normalize01((transit.A8 + transit.A9) / 1_000_000, 0, 10);
    const trendMomentum = previousQuarter
      ? normalize01((tam - previousQuarter.specialties[sp].tam) / previousQuarter.specialties[sp].tam, -0.1, 0.1)
      : 0.5;

    const score = fitScore({ tamNormalized, competitionSaturation, purchasingPower, transitAccess, trendMomentum });

    specialties[sp] = {
      radiusKm: SPEC_RADII[sp],
      competitors,
      tam,
      marketShare: market.share,
      ownStrength: market.ownStrength,
      patients,
      revenue,
      fitScore: score,
      light: lightFromScore(score),
      breakdown: { tamNormalized, competitionSaturation, purchasingPower, transitAccess, trendMomentum },
    };
  }

  return {
    asOf: inputs.asOf,
    generatedAt: new Date().toISOString(),
    target,
    populationAggregate: popAgg,
    transit,
    specialties,
  };
}


// === pipeline/history ===
const SPECIALTIES = ['family_medicine','obstetrics','psychiatry','health_screening'];
function buildHistory(snapshots) {
  const sorted = [...snapshots].sort((a,b) => a.asOf.localeCompare(b.asOf));
  const out = { quarters: sorted.map(s => s.asOf) };
  for (const sp of SPECIALTIES) {
    out[sp] = { fitScore: [], tam: [], revenueTotal: [] };
    for (const snap of sorted) {
      const s = snap.specialties[sp] || {};
      out[sp].fitScore.push(s.fitScore ?? null);
      out[sp].tam.push(s.tam ?? null);
      out[sp].revenueTotal.push(s.revenue?.total ?? null);
    }
  }
  return out;
}




// Public API for the Code node:

return {
  runPipeline, buildHistory, competitorsFor, aggregatePopulation, SPEC_RADII,
  quarterlyTam, quarterlyRevenue, expectedMarketShare, competitorStrength, fitScore, lightFromScore,
  haversineKm, withinRadius,
  parseMoiPopulation, aggregateByAgeBuckets,
  parseNhiFacilities, hasSpecialty,
  parseNhiClaims, aggregateQuarter,
  parseGooglePlaces, mergeWithNhi,
  parseTycgBirths, quarterBirths,
  parseAirportMrt, quarterStationFlow,
  parseTelecom, aggregateByRadius,
  parseMoeSchools, countByLevel,
  parseElderlyFacilities, totalBedsByDistrict,
  parseMoiRealestate, medianUnitPrice,
  parseTycgInvoice, quarterInvoiceTotals,
  parseMolLabor, latestInsured,
  parseDgbasIncome, latestForCity,
  parseMoeaHwaYa, totalEmployees,
  isInQuarter, Q_MONTHS,
};