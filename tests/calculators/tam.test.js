import { quarterlyTam } from '../../src/calculators/tam.js';

const baseInput = {
  populationByAge: { '0-14': 1500, '15-19': 700, '20-44': 5000, '45-64': 3000, '65+': 1800 },
  femalePopulationByAge: { '20-44': 2400 },
  recentQuarterBirths: 30,
  highIncomeRatio: 0.25,
};

describe('quarterlyTam', () => {
  test('family_medicine = total_pop × rate ÷ 4', () => {
    const total = 1500+700+5000+3000+1800; // 12000
    expect(quarterlyTam('family_medicine', baseInput))
      .toBeCloseTo(total * 2.4 / 4, 0);
  });

  test('obstetrics = female 20-44 × rate ÷ 4 + births × 6', () => {
    const expected = 2400 * 0.8 / 4 + 30 * 6;
    expect(quarterlyTam('obstetrics', baseInput)).toBeCloseTo(expected, 0);
  });

  test('psychiatry uses 18+ population', () => {
    const adults = 5000 + 3000 + 1800; // 9800（15-19 不算成人）
    expect(quarterlyTam('psychiatry', baseInput))
      .toBeCloseTo(adults * 0.35 / 4, 0);
  });

  test('health_screening uses 35-65 × high income ratio', () => {
    // 簡化：以 45-64 + 部分 20-44 推估 35-65（用係數 0.6）
    const target = 3000 + 5000*0.4; // 5000
    const expected = target * 0.25 * 0.12 / 4;
    expect(quarterlyTam('health_screening', baseInput)).toBeCloseTo(expected, 0);
  });

  test('throws on unknown specialty', () => {
    expect(() => quarterlyTam('dermatology', baseInput)).toThrow(/Unknown specialty/);
  });

  test('obstetrics with missing recentQuarterBirths defaults to 0', () => {
    const { recentQuarterBirths, ...rest } = baseInput;
    expect(quarterlyTam('obstetrics', rest)).toBeCloseTo(2400 * 0.8 / 4, 0);
  });

  test('health_screening falls back to HIGH_INCOME_RATIO_DEFAULT', () => {
    const { highIncomeRatio, ...rest } = baseInput;
    const target = 3000 + 5000*0.4;
    const expected = target * 0.25 * 0.12 / 4;  // 0.25 = HIGH_INCOME_RATIO_DEFAULT
    expect(quarterlyTam('health_screening', rest)).toBeCloseTo(expected, 0);
  });
});
