// src/calculators/constants.js
// 資料來源：健保署統計年報、衛福部統計處（年度均值）
export const ANNUAL_VISIT_RATE = {
  family_medicine: 2.4,    // 家醫科 每人年就醫次數
  obstetrics: 0.8,         // 婦產科 每 20-44 歲女性年就醫次數
  psychiatry: 0.35,        // 精神科 每 18+ 年就醫次數
  health_screening: 0.12,  // 高端健檢 每 35-65 歲 + 高所得族群年滲透率
};

export const POSTPARTUM_FOLLOWUP = 6;  // 每名新生兒的產後追蹤次數
export const HIGH_INCOME_RATIO_DEFAULT = 0.25;  // 高所得占比（家庭收支調查校準後可覆蓋）

export const AVG_NHI_CLAIM_PER_VISIT = {
  family_medicine: 420,
  obstetrics: 680,
  psychiatry: 950,
  health_screening: 0,   // 自費，無健保
};

export const SELF_PAY_DEFAULTS = {
  family_medicine: { ratio: 0.20, price: 1500 },
  obstetrics:      { ratio: 0.30, price: 2500 },
  health_screening:{ ratio: 1.00, price: 15000 },
  psychiatry:      { ratio: 0.40, price: 2000 },
};
