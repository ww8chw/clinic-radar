// src/calculators/tam.js
import { ANNUAL_VISIT_RATE, POSTPARTUM_FOLLOWUP } from './constants.js';

function sumPop(pop) {
  return Object.values(pop).reduce((a,b) => a+b, 0);
}

export function quarterlyTam(specialty, input) {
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
        + recentQuarterBirths * POSTPARTUM_FOLLOWUP;
    }

    case 'psychiatry': {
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
      return target * highIncomeRatio * ANNUAL_VISIT_RATE.health_screening / 4;
    }

    default:
      throw new Error(`Unknown specialty: ${specialty}`);
  }
}
