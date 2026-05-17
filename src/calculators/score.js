const WEIGHTS = {
  tamNormalized: 0.35,
  competitionSaturation: 0.25,   // 注意：實際分數 = 1 - 飽和度
  purchasingPower: 0.20,
  transitAccess: 0.10,
  trendMomentum: 0.10,
};

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

export function fitScore(inputs) {
  const score =
    WEIGHTS.tamNormalized * clamp(inputs.tamNormalized, 0, 1)
    + WEIGHTS.competitionSaturation * clamp(1 - inputs.competitionSaturation, 0, 1)
    + WEIGHTS.purchasingPower * clamp(inputs.purchasingPower, 0, 1)
    + WEIGHTS.transitAccess * clamp(inputs.transitAccess, 0, 1)
    + WEIGHTS.trendMomentum * clamp(inputs.trendMomentum, 0, 1);
  return clamp(score * 100, 0, 100);
}

export function lightFromScore(score) {
  if (score >= 70) return 'green';
  if (score >= 50) return 'yellow';
  return 'red';
}
