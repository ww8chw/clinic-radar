import { quarterlyRevenue } from '../../src/calculators/revenue.js';

describe('quarterlyRevenue', () => {
  test('family_medicine with defaults', () => {
    // 1000 人次 × NT$420 健保 + 1000 × 0.20 × NT$1500 自費 = 420000 + 300000
    const r = quarterlyRevenue('family_medicine', { patients: 1000 });
    expect(r.nhi).toBeCloseTo(420000, 0);
    expect(r.selfPay).toBeCloseTo(300000, 0);
    expect(r.total).toBeCloseTo(720000, 0);
  });

  test('health_screening is pure self-pay', () => {
    const r = quarterlyRevenue('health_screening', { patients: 50 });
    expect(r.nhi).toBe(0);
    expect(r.selfPay).toBeCloseTo(50 * 1.0 * 15000, 0);
  });

  test('overrides allow custom self-pay ratio/price', () => {
    const r = quarterlyRevenue('family_medicine', {
      patients: 1000,
      selfPayRatio: 0.5,
      selfPayPrice: 2000,
    });
    expect(r.selfPay).toBeCloseTo(1000 * 0.5 * 2000, 0);
  });
});
