const NEW_CLINIC_DISCOUNT = 0.7;  // spec §6.3

export function competitorStrength(c) {
  const nhi = (c.quarterlyNhiClaim ?? 0) * 0.6;
  const google = ((c.googleRating ?? 0) * (c.googleReviewCount ?? 0)) * 0.4;
  return nhi + google;
}

function median(nums) {
  if (nums.length === 0) return 0;
  const s = [...nums].sort((a,b) => a-b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid-1] + s[mid]) / 2;
}

export function expectedMarketShare(competitors) {
  if (competitors.length === 0) {
    return { share: 1, medianStrength: 0, totalStrength: 0, ownStrength: 0 };
  }
  const strengths = competitors.map(competitorStrength);
  const med = median(strengths);
  const own = med * NEW_CLINIC_DISCOUNT;
  const total = strengths.reduce((a,b) => a+b, 0);
  const share = own / (total + own);
  return { share, medianStrength: med, totalStrength: total, ownStrength: own };
}
