import { parse } from 'csv-parse/sync';

export function parseMolLabor(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    yearMonth: r['統計年月'],
    city: r['縣市'],
    district: r['鄉鎮市區'],
    insured: Number(r['投保人數']),
  }));
}

export function latestInsured(rows, district) {
  const filtered = rows.filter(r => r.district === district);
  if (filtered.length === 0) return 0;
  const latest = filtered.reduce((a, b) => (a.yearMonth > b.yearMonth ? a : b));
  return latest.insured;
}
