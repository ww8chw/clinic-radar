// Shared quarter-tag helpers for monthly CSV scrapers.
// yearMonth format: "YYYYMM" (e.g. "202504").
// quarterTag format: "YYYYQn" (e.g. "2025Q2").

export const Q_MONTHS = {
  Q1: ['01','02','03'],
  Q2: ['04','05','06'],
  Q3: ['07','08','09'],
  Q4: ['10','11','12'],
};

export function isInQuarter(yearMonth, quarterTag) {
  const [year, q] = quarterTag.split('Q');
  const months = Q_MONTHS['Q' + q];
  if (!months) return false;
  return yearMonth.startsWith(year) && months.includes(yearMonth.slice(4));
}
