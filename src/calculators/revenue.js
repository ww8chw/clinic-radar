import { AVG_NHI_CLAIM_PER_VISIT, SELF_PAY_DEFAULTS } from './constants.js';

export function quarterlyRevenue(specialty, { patients, selfPayRatio, selfPayPrice }) {
  const nhiPerVisit = AVG_NHI_CLAIM_PER_VISIT[specialty] ?? 0;
  const defaults = SELF_PAY_DEFAULTS[specialty] ?? { ratio: 0, price: 0 };
  const ratio = selfPayRatio ?? defaults.ratio;
  const price = selfPayPrice ?? defaults.price;

  const nhi = patients * nhiPerVisit;
  const selfPay = patients * ratio * price;
  return { nhi, selfPay, total: nhi + selfPay };
}
