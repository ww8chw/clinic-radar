import { parse } from 'csv-parse/sync';
import { isInQuarter } from './_quarter.js';

export function parseTycgBirths(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    yearMonth: r['年月'],
    district: r['鄉鎮市區'],
    births: Number(r['出生人數']),
  }));
}

export function quarterBirths(rows, district, quarterTag) {
  return rows
    .filter(r => r.district === district && isInQuarter(r.yearMonth, quarterTag))
    .reduce((s, r) => s + r.births, 0);
}
