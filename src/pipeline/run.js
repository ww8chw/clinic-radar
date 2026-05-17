import { quarterlyTam } from '../calculators/tam.js';
import { expectedMarketShare } from '../calculators/competition.js';
import { quarterlyRevenue } from '../calculators/revenue.js';
import { fitScore, lightFromScore } from '../calculators/score.js';
import { competitorsFor, aggregatePopulation, SPEC_RADII } from './derive.js';

const SPECIALTIES = ['family_medicine','obstetrics','psychiatry','health_screening'];

function normalize01(val, min, max) {
  if (max <= min) return 0;
  return Math.max(0, Math.min(1, (val - min) / (max - min)));
}

export function runPipeline(inputs) {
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
