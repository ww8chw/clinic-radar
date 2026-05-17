import { parse } from 'csv-parse/sync';

export function parseTycgBirths(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    yearMonth: r['年月'],
    district: r['鄉鎮市區'],
    births: Number(r['出生人數']),
  }));
}

const Q_MONTHS = {
  Q1: ['01','02','03'],
  Q2: ['04','05','06'],
  Q3: ['07','08','09'],
  Q4: ['10','11','12'],
};

export function quarterBirths(rows, district, quarterTag) {
  // quarterTag 形如 "2025Q2"
  const [year, q] = quarterTag.split('Q');
  const months = Q_MONTHS['Q'+q];
  return rows
    .filter(r => r.district === district
      && r.yearMonth.startsWith(year)
      && months.includes(r.yearMonth.slice(4)))
    .reduce((s, r) => s + r.births, 0);
}
