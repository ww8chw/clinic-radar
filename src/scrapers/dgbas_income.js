import { parse } from 'csv-parse/sync';

export function parseDgbasIncome(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    year: Number(r['年度']),
    city: r['縣市'],
    avgHouseholdDisposable: Number(r['平均每戶可支配所得']),
    avgPerCapitaDisposable: Number(r['平均每人可支配所得']),
    medicalShareOfSpending: Number(r['醫療保健支出占比']),
  }));
}

export function latestForCity(rows, city) {
  const filtered = rows.filter(r => r.city === city);
  if (filtered.length === 0) return null;
  return filtered.reduce((a, b) => (a.year > b.year ? a : b));
}
