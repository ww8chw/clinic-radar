import { readFileSync } from 'fs';
import { runPipeline } from '../../src/pipeline/run.js';

const inputs = JSON.parse(readFileSync('tests/fixtures/pipeline_inputs.json', 'utf-8'));

describe('runPipeline', () => {
  const result = runPipeline(inputs);

  test('returns 4 specialty results', () => {
    expect(Object.keys(result.specialties).sort())
      .toEqual(['family_medicine','health_screening','obstetrics','psychiatry']);
  });

  test('each specialty has tam, share, revenue, score, light', () => {
    for (const s of Object.values(result.specialties)) {
      expect(s.tam).toBeGreaterThan(0);
      expect(s.marketShare).toBeGreaterThan(0);
      expect(s.marketShare).toBeLessThanOrEqual(1);
      expect(s.revenue.total).toBeGreaterThan(0);
      expect(s.fitScore).toBeGreaterThanOrEqual(0);
      expect(s.fitScore).toBeLessThanOrEqual(100);
      expect(['green','yellow','red']).toContain(s.light);
    }
  });

  test('top-level metadata present', () => {
    expect(result.asOf).toBe('2025Q2');
    expect(result.target.lat).toBeCloseTo(25.0586, 4);
  });
});
