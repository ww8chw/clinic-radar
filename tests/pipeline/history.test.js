import { buildHistory } from '../../src/pipeline/history.js';

describe('buildHistory', () => {
  test('extracts time series from snapshots', () => {
    const snapshots = [
      { asOf: '2025Q1', specialties: { family_medicine: { fitScore: 70, tam: 6000, revenue: { total: 500000 } } } },
      { asOf: '2025Q2', specialties: { family_medicine: { fitScore: 75, tam: 7200, revenue: { total: 620000 } } } },
    ];
    const h = buildHistory(snapshots);
    expect(h.quarters).toEqual(['2025Q1','2025Q2']);
    expect(h.family_medicine.fitScore).toEqual([70, 75]);
    expect(h.family_medicine.tam).toEqual([6000, 7200]);
  });
});
