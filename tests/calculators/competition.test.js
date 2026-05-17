import { competitorStrength, expectedMarketShare } from '../../src/calculators/competition.js';

describe('competitorStrength', () => {
  test('weighted blend of NHI claim and Google signal', () => {
    const c = { quarterlyNhiClaim: 1_000_000, googleRating: 4.5, googleReviewCount: 100 };
    // 1_000_000 × 0.6 + (4.5 × 100) × 0.4 = 600000 + 180
    expect(competitorStrength(c)).toBeCloseTo(600180, 0);
  });

  test('missing google fields treated as 0', () => {
    const c = { quarterlyNhiClaim: 500_000 };
    expect(competitorStrength(c)).toBeCloseTo(300_000, 0);
  });
});

describe('expectedMarketShare', () => {
  test('new clinic with median × 0.7 share calc', () => {
    const competitors = [
      { quarterlyNhiClaim: 1_000_000, googleRating: 4, googleReviewCount: 50 },
      { quarterlyNhiClaim: 800_000,   googleRating: 5, googleReviewCount: 80 },
      { quarterlyNhiClaim: 600_000,   googleRating: 3, googleReviewCount: 20 },
    ];
    const result = expectedMarketShare(competitors);
    expect(result.share).toBeGreaterThan(0);
    expect(result.share).toBeLessThan(1);
    expect(result.medianStrength).toBeGreaterThan(0);
  });

  test('empty competitors → share = 1', () => {
    expect(expectedMarketShare([]).share).toBe(1);
  });
});
