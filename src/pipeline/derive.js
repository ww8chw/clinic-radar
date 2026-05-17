import { withinRadius } from '../calculators/geo.js';
import { hasSpecialty } from '../scrapers/nhi_facilities.js';

const RADII = {
  family_medicine: 1,
  obstetrics: 3,
  psychiatry: 3,
  health_screening: 10,
};

export function competitorsFor(specialty, target, facilities) {
  const inRadius = withinRadius(target, facilities, RADII[specialty]);
  // facilities use 中文 specialty names; hasSpecialty maps EN key to keywords
  return inRadius.filter(f => hasSpecialty(f, specialty));
}

export function aggregatePopulation(populationRows) {
  const sum = { '0-14':0,'15-19':0,'20-44':0,'45-64':0,'65+':0 };
  let female2044 = 0;
  for (const row of populationRows) {
    for (const k of Object.keys(sum)) sum[k] += row.ageBuckets[k] ?? 0;
    female2044 += row.femaleAge20_44 ?? 0;
  }
  return { populationByAge: sum, femalePopulationByAge: { '20-44': female2044 } };
}

export const SPEC_RADII = RADII;
