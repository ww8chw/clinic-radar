import { parse } from 'csv-parse/sync';

export function parseMoeaHwaYa(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    company: r['廠商名稱'],
    park: r['進駐園區'],
    employees: Number(r['員工數'] || 0),
    industry: r['行業別'],
    address: r['地址'],
    lat: Number(r['緯度']),
    lng: Number(r['經度']),
  }));
}

export function totalEmployees(rows) {
  return rows.reduce((s, r) => s + r.employees, 0);
}
