import { fitScore, lightFromScore } from '../../src/calculators/score.js';

describe('fitScore', () => {
  test('all 1.0 inputs → 100', () => {
    const s = fitScore({
      tamNormalized: 1,
      competitionSaturation: 0,   // (1 - 0) = 1
      purchasingPower: 1,
      transitAccess: 1,
      trendMomentum: 1,
    });
    expect(s).toBeCloseTo(100, 5);
  });

  test('weighted sum', () => {
    const s = fitScore({
      tamNormalized: 0.5,
      competitionSaturation: 0.5,
      purchasingPower: 0.5,
      transitAccess: 0.5,
      trendMomentum: 0.5,
    });
    // 0.35×0.5 + 0.25×0.5 + 0.20×0.5 + 0.10×0.5 + 0.10×0.5 = 0.5 → 50
    expect(s).toBeCloseTo(50, 5);
  });

  test('clamps to 0..100', () => {
    expect(fitScore({ tamNormalized: 2, competitionSaturation: -1, purchasingPower: 1.5, transitAccess: 1, trendMomentum: 1 })).toBeLessThanOrEqual(100);
  });
});

describe('lightFromScore', () => {
  test('green >= 70', () => expect(lightFromScore(70)).toBe('green'));
  test('yellow 50-69', () => expect(lightFromScore(65)).toBe('yellow'));
  test('red < 50', () => expect(lightFromScore(49)).toBe('red'));
});
