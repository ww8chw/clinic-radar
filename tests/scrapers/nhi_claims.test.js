import { readFileSync } from 'fs';
import { parseNhiClaims, aggregateQuarter } from '../../src/scrapers/nhi_claims.js';

const sample = readFileSync('tests/fixtures/nhi_claims_sample.csv', 'utf-8');

describe('parseNhiClaims', () => {
  test('returns rows with normalized claim TWD', () => {
    const rows = parseNhiClaims(sample);
    expect(rows[0].monthlyClaimTwd).toBe(2900000);
    expect(rows[0].code).toBe('3501012345');
  });
});

describe('aggregateQuarter', () => {
  test('sums 3 months of one facility', () => {
    const months = [
      { yearMonth: '202504', code: '3501012345', monthlyClaimTwd: 2900000 },
      { yearMonth: '202505', code: '3501012345', monthlyClaimTwd: 3000000 },
      { yearMonth: '202506', code: '3501012345', monthlyClaimTwd: 3100000 },
    ];
    const out = aggregateQuarter(months);
    expect(out['3501012345'].quarterlyNhiClaim).toBe(9000000);
  });
});
